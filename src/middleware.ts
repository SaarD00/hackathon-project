import { convexAuthNextjsMiddleware, createRouteMatcher, nextjsMiddlewareRedirect } from "@convex-dev/auth/nextjs/server";
import { NextResponse } from "next/server";
import { isByPassRoutes, isProtectedRoutes, isPublicRoutes } from "./lib/permissions";
import { IS_WAITLIST_MODE } from "./lib/release-mode";

const ByPassMatcher = createRouteMatcher(isByPassRoutes);
const PublicMatcher = createRouteMatcher(isPublicRoutes);
const ProtectedMatcher = createRouteMatcher(isProtectedRoutes);
const WaitlistBlockedPageMatcher = createRouteMatcher([
    "/auth(.*)",
    "/dashboard(.*)",
    "/billing(.*)",
    "/dev(.*)",
]);
const WaitlistBlockedApiMatcher = createRouteMatcher([
    "/api/ai(.*)",
    "/api/generate(.*)",
    "/api/project(.*)",
    "/api/export(.*)",
]);

export default convexAuthNextjsMiddleware(async (request, { convexAuth }) => {
    if (IS_WAITLIST_MODE) {
        if (WaitlistBlockedApiMatcher(request)) {
            return NextResponse.json(
                { error: "Drawply is currently in private beta. Join the waitlist at /." },
                { status: 403 }
            );
        }
        if (WaitlistBlockedPageMatcher(request)) {
            return nextjsMiddlewareRedirect(request, "/#waitlist");
        }
        return;
    }

    if (ByPassMatcher(request)) return;
    const authed = await convexAuth.isAuthenticated();
    if (PublicMatcher(request) && authed) {
        return nextjsMiddlewareRedirect(request, "/dashboard");
    }
    if (ProtectedMatcher(request) && !authed) {
        return nextjsMiddlewareRedirect(request, "/auth/sign-in");
    }
}, {
    cookieConfig: {
        maxAge: 60 * 60 * 24 * 30
    }
});
 
export const config = {
  // The following matcher runs middleware on all routes
  // except static assets.
  matcher: ["/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)"],
};