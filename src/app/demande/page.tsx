import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { parseRequestPrefill, requestPath } from "@/features/app/create/prefill";
import { GuestRequestForm } from "@/features/app/create/ui/RequestForms";
import { GuestRequestFrame } from "@/features/app/create/ui/GuestRequestFrame";

type QueryValue = string | string[] | undefined;

interface PageProps {
  searchParams: Promise<Record<string, QueryValue>>;
}

/**
 * The request form for a visitor with no session (guest_request_spec.md §1):
 * the same four steps as `/create`, outside the app's shell — that shell's
 * bottom bar, bell and menus all lead to pages a visitor cannot open.
 * `/create` sends a signed-out visitor here; someone signed in is sent back.
 */
export default async function GuestRequestPage({ searchParams }: PageProps) {
  const query = await searchParams;
  const kind = query.type === "moving" ? "moving" : "items";
  const prefill = parseRequestPrefill(query, new Date());

  const session = await auth.api.getSession({ headers: await headers() });
  if (session) redirect(requestPath("/create", kind, prefill));

  return (
    <GuestRequestFrame>
      <GuestRequestForm kind={kind} prefill={prefill} />
    </GuestRequestFrame>
  );
}
