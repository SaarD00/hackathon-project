export const isByPassRoutes = [
  "/api/polar/webhook",
  "/api/inngest(.*)",
  "/api/waitlist(.*)",
  "/api/auth",
  "/convex(.*)",
  "/waitlist",
];

export const isProtectedRoutes = [
  "/dashboard(.*)",
];

export const isPublicRoutes = [
  "/auth(.*)",
  "/",
];

export const isWaitlistBlockedRoutes = [
  "/auth(.*)",
  "/dashboard(.*)",
  "/billing(.*)",
  "/dev(.*)",
];
