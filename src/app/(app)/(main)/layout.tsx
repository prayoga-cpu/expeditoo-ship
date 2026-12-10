import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { MainLayout } from "@/components/layouts/MainLayout";
import { VisitorFrame } from "@/components/layouts/VisitorFrame";

/**
 * The app's shell for someone signed in; a plain frame for a visitor
 * (public_help_spec.md §4). Almost every page here is behind the proxy and
 * never renders without a session. The exception is one job's page, which the
 * home page links to — and the shell around it offered a visitor nothing they
 * could open. Decided here, on the server, so the shell is never drawn first
 * and swapped.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return <VisitorFrame>{children}</VisitorFrame>;
  return <MainLayout>{children}</MainLayout>;
}
