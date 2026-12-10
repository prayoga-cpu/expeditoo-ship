"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { isJobReference, isLandingIntent } from "@/lib/landing-intent";
import { safeCallbackPath } from "@/lib/safe-redirect";

/**
 * Keeps `intent`, `ref` and a checked `callbackUrl` when someone hops between
 * login and signup.
 * Anything else in the query — `verified=true`, say — belongs to the page it
 * is on and is dropped.
 */
export function carriedIntentQuery(params: URLSearchParams): string {
  const carried = new URLSearchParams();
  const intent = params.get("intent");
  if (isLandingIntent(intent)) {
    carried.set("intent", intent);
    const reference = params.get("ref");
    if (isJobReference(reference)) carried.set("ref", reference);
  }
  // Where the person was headed — a guest's request waits on `/create`
  // (guest_request_spec.md §4). Checked: only an in-app path is carried.
  const next = safeCallbackPath(params.get("callbackUrl"));
  if (next) carried.set("callbackUrl", next);

  const query = carried.toString();
  return query ? `?${query}` : "";
}

/** The "Don't have an account? Sign up" line, minus the amnesia. */
export function AuthSwitchLink({
  to,
  prompt,
  action,
  className = "text-center text-muted-foreground mt-6",
}: {
  to: "/signin" | "/signup";
  prompt: string;
  action: string;
  /**
   * Placement is the page's call. Both auth pages now put this line under
   * the subtitle: as the last element of the card it fell below the fold on a
   * 768px-high laptop, and somebody without an account never saw it.
   */
  className?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  return (
    <p className={className}>
      {prompt}{" "}
      <button
        type="button"
        onClick={() => router.push(`${to}${carriedIntentQuery(searchParams)}`)}
        className="text-primary hover:text-primary/80 font-semibold"
      >
        {action}
      </button>
    </p>
  );
}
