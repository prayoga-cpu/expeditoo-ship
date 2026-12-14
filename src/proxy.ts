import { auth } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import * as usersDAL from "@/server/dal/users.dal";
import { adminLandingFor, canOpenAdminPath } from "@/lib/admin-access";

/**
 * Next.js 16 proxy.ts - Route protection
 * Replaces middleware.ts in Next.js 15
 */

// ============================================================================
// CORS for the Expedion client
// ============================================================================
//
// Expedion is a Flutter app served from its own origin — a Vercel deployment in
// production, a random `localhost:<port>` under `flutter run -d chrome`. Every
// call it makes to `/api/auth/*` or `/api/expedion/*` is therefore cross-origin,
// and a browser will not send one without a passing preflight. Next.js adds no
// CORS headers on its own and Better Auth only adds them inside particular
// plugins, so without this the client fails before the request is dispatched —
// which is indistinguishable, from the client's side, from the server being
// down.
//
// `Access-Control-Allow-Origin` echoes the requesting origin rather than `*`,
// because these requests carry credentials (a bearer session token, and cookies
// for the web app) and browsers reject `*` in that case. An origin that is not
// allowed gets no CORS headers, so the browser blocks it — the intended answer,
// not an oversight.

/** `/api/auth/*` is Better Auth; `/api/expedion/*` is the quotes bridge. */
const CORS_PREFIXES = ["/api/auth", "/api/expedion"];

const ALLOWED_HEADERS = [
  "Content-Type",
  "Authorization",
  // Named explicitly: the legacy shared-key path sends it, and a header absent
  // from this list fails preflight even when the request itself would succeed.
  "x-expedion-uid",
];

const ALLOWED_METHODS = ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"];

function allowedOrigins(): string[] {
  return [
    process.env.NEXT_PUBLIC_APP_URL,
    // The deployment's own hostnames, injected by Vercel. Included for the same
    // reason auth.ts trusts them: NEXT_PUBLIC_APP_URL is hand-maintained, and a
    // deployment whose variable still names the previous domain would otherwise
    // refuse credentialed requests from its own pages.
    process.env.VERCEL_PROJECT_PRODUCTION_URL &&
      `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`,
    process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
    ...(process.env.EXPEDION_APP_ORIGINS?.split(",") ?? []),
  ]
    .map((origin) => (origin ? origin.trim() : origin))
    .filter(Boolean) as string[];
}

/**
 * Outside production, any loopback port is allowed.
 *
 * `flutter run` picks a fresh random port every launch, so pinning one in the
 * environment would mean editing it before each run. Gated on NODE_ENV, so a
 * production deployment never trusts a local origin.
 */
function isDevLoopback(origin: string): boolean {
  if (process.env.NODE_ENV === "production") return false;
  try {
    const { hostname, protocol } = new URL(origin);
    return (
      protocol === "http:" &&
      (hostname === "localhost" || hostname === "127.0.0.1")
    );
  } catch {
    return false;
  }
}

function withCors(response: NextResponse, origin: string): NextResponse {
  response.headers.set("Access-Control-Allow-Origin", origin);
  response.headers.set("Access-Control-Allow-Credentials", "true");
  response.headers.set(
    "Access-Control-Allow-Methods",
    ALLOWED_METHODS.join(", ")
  );
  response.headers.set(
    "Access-Control-Allow-Headers",
    ALLOWED_HEADERS.join(", ")
  );
  // Better Auth returns the session token in this header on sign-in. Without
  // exposing it the browser hides it from the client, and the Flutter web build
  // signs in successfully then goes anonymous on the very next request.
  response.headers.set("Access-Control-Expose-Headers", "set-auth-token");
  response.headers.set("Access-Control-Max-Age", "86400");
  // The response varies by origin, so a cache must not serve one origin's
  // headers to another.
  response.headers.append("Vary", "Origin");
  return response;
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // ---- API surface: CORS only, never the page redirects below -------------
  const isCorsPath = CORS_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (isCorsPath) {
    const origin = req.headers.get("origin");
    // Same-origin requests send no Origin header and need nothing added.
    if (!origin) return NextResponse.next();

    const permitted = allowedOrigins().includes(origin) || isDevLoopback(origin);

    if (req.method === "OPTIONS") {
      // Answered here rather than at a route with no OPTIONS handler, which
      // would 405 the preflight.
      const preflight = new NextResponse(null, { status: 204 });
      return permitted ? withCors(preflight, origin) : preflight;
    }

    const response = NextResponse.next();
    return permitted ? withCors(response, origin) : response;
  }

  // Protected routes that require authentication
  const protectedRoutes = [
    "/home",
    "/profile",
    "/settings",
    "/messages",
    "/deliveries",
    "/expedion",
    "/notifications",
    "/carrier",
    // « Mes demandes » and the driver area drew the app's shell for a visitor
    // with no session (public_help_spec.md §3). `/listing/` — one job's page —
    // is public and does not start with `/listings`.
    "/listings",
    "/driver",
    // The search by two towns (carrier_search_spec.md); a driver's reviews page
    // under it was never a visitor's.
    "/carriers",
  ];

  // Admin-only routes
  const adminRoutes = ["/admin"];

  // Check if current path starts with any protected route
  const isProtectedRoute = protectedRoutes.some((route) =>
    pathname.startsWith(route)
  );

  const isAdminRoute = adminRoutes.some((route) => pathname.startsWith(route));

  // If not a protected route, allow access
  if (!isProtectedRoute && !isAdminRoute) {
    return NextResponse.next();
  }

  // Get session from better-auth
  const session = await auth.api.getSession({
    headers: req.headers,
  });

  // Redirect to signin if not authenticated
  if (!session && (isProtectedRoute || isAdminRoute)) {
    const url = req.nextUrl.clone();
    url.pathname = "/signin";
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  // An admin viewing this account is exempt from the account's own gates.
  //
  // Impersonation exists to see what the user sees, and the verification wall
  // is the one thing that shows nothing at all -- an admin cannot click a link
  // in somebody else's inbox, so every unverified account was unviewable.
  // Suspended accounts are the same case: the whole reason to look is usually
  // that something is wrong with the account.
  const isImpersonating = Boolean(session?.session?.impersonatedBy);

  // Check email verification
  if (
    session &&
    !session.user.emailVerified &&
    isProtectedRoute &&
    !isImpersonating
  ) {
    // Allow access to verification-related pages
    if (pathname.startsWith("/verify-email")) {
      return NextResponse.next();
    }

    // Redirect unverified users to verification page
    const url = req.nextUrl.clone();
    url.pathname = "/verify-email";
    // The page's resend button needs the address, and the session knows it:
    // without it the person was asked to type an email they had just used.
    if (session.user.email) {
      url.searchParams.set("email", session.user.email);
    }
    return NextResponse.redirect(url);
  }

  // Check staff access for admin routes (roles_spec.md §5): which page each
  // staff role may open lives in admin-access.ts, and nowhere else.
  if (isAdminRoute && session) {
    try {
      // Get user roles from database, per request (roles_spec.md §6 case 5)
      const user = await usersDAL.getUserById(session.user.id);
      const roles = user?.roles.map((r) => r.role) ?? [];

      if (!canOpenAdminPath(roles, pathname)) {
        // Staff are sent to the first page they may see; everyone else home.
        const landing = adminLandingFor(roles);
        const url = req.nextUrl.clone();
        url.pathname = landing ?? "/home";
        // The query belonged to the page that was refused.
        if (landing) url.search = "";
        return NextResponse.redirect(url);
      }
    } catch (error) {
      console.error("[Proxy] Error checking admin role:", error);
      // On error, redirect to home for safety
      const url = req.nextUrl.clone();
      url.pathname = "/home";
      return NextResponse.redirect(url);
    }
  }

  // Allow access
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - /api routes (API routes)
     * - /_next/static (static files)
     * - /_next/image (image optimization files)
     * - /favicon.ico, /robots.txt, etc. (public files)
     */
    "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|.*\\.png$|.*\\.jpg$|.*\\.jpeg$|.*\\.gif$|.*\\.svg$|.*\\.ico$).*)",
    // The two API surfaces the Expedion client calls cross-origin. Named
    // explicitly because the pattern above deliberately excludes /api; they
    // take the CORS branch above and never the page-protection logic.
    "/api/auth/:path*",
    "/api/expedion/:path*",
  ],
};
