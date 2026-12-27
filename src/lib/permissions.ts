export const isByPassRoutes = [
  "/api/polar/webhook",
  "/api/billing/webhook",
  "/api/inngest(.*)",
  "/api/waitlist(.*)",
  "/api/auth",
  "/convex(.*)",
  "/waitlist",
  "/robots.txt",
  "/sitemap.xml",
  "/manifest.webmanifest",
  "/opengraph-image",
  "/twitter-image",
  "/_vercel(.*)",
];

export const isProtectedRoutes = [
  "/dashboard(.*)",
  "/billing(.*)",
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
