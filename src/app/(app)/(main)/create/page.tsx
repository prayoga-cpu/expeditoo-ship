import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { DraftForm, StartRequestForm } from "@/features/app/create/ui/RequestForms";
import {
  parseRequestPrefill,
  prefillQuery,
  requestPath,
} from "@/features/app/create/prefill";

type QueryValue = string | string[] | undefined;

interface PageProps {
  searchParams: Promise<{
    draft?: string;
    step?: string;
    publish?: string;
    type?: string;
    assistant?: string;
    title?: QueryValue;
    from?: QueryValue;
    to?: QueryValue;
    date?: QueryValue;
    weight?: QueryValue;
    size?: QueryValue;
  }>;
}

/** The Budget step, where a request is published. */
const BUDGET_STEP = 3;

/**
 * Request transport for an object — or finish one saved earlier
 * (`?draft=<id>`, docs/specs/draft_requests_spec.md §2). `?type=moving` opens
 * it as a move — the link to share for « devis déménagement »
 * (client_feedback_2026_10_31_spec.md §2.2). `?title=&from=&to=&date=` is
 * what the landing page's search card carries: starting values for a new
 * request, checked once here and never applied to a draft
 * (landing_2026_11_spec.md §5).
 *
 * The job it creates is `origin: "direct"` — stamped by the service, never
 * sent from here — so the requester owns it and chooses which carrier's offer
 * to accept, rather than an operator awarding it for them. The query is read
 * here, on the server, so no client component needs `useSearchParams` and the
 * Suspense boundary it would demand.
 *
 * **A new request opens without a session** (guest_request_spec.md), on
 * `/demande`: the visitor fills it there, and the account is asked for at
 * « Publier ». A draft and
 * the assistant still need one — a draft lives in an account, and the
 * assistant's reading is a paid call.
 */
export default async function CreateJobPage({ searchParams }: PageProps) {
  const query = await searchParams;
  const { draft, step, publish, type, assistant } = query;
  // Read per request, on the server: which days are still ahead is a question
  // for the clock, and this page is never prerendered (it reads the session).
  const prefill = draft ? null : parseRequestPrefill(query, new Date());

  const kind = type === "moving" ? "moving" : "items";
  const session = await auth.api.getSession({ headers: await headers() });
  // No session: the same form on its own public page, outside this shell.
  if (!session && !draft && assistant !== "1") {
    redirect(requestPath("/demande", kind, prefill));
  }

  // A draft or the assistant, signed out: sign in and come back by the whole
  // link — « Publier maintenant »'s Budget step on a draft, `?type=moving`.
  if (!session) {
    const back = new URLSearchParams({
      ...(draft && { draft }),
      ...(step && { step }),
      ...(publish && { publish }),
      ...(type && { type }),
      // « Ou dictez votre demande » on the home page (H1): the box opens once
      // the visitor is back from signing in.
      ...(assistant === "1" && { assistant: "1" }),
      ...prefillQuery(prefill),
    }).toString();
    const target = back ? `/create?${back}` : "/create";
    redirect(`/signin?callbackUrl=${encodeURIComponent(target)}`);
  }

  if (!draft) return <StartRequestForm kind={kind} prefill={prefill} />;

  return (
    <DraftForm
      draftId={draft}
      startStep={step === "budget" ? BUDGET_STEP : 0}
      publishNow={publish === "now"}
    />
  );
}
