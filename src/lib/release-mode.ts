export type AppReleaseMode = "waitlist" | "app";

/**
 * Controls whether the deployment runs in public Waitlist Mode or full App Mode.
 *
 * Set `NEXT_PUBLIC_APP_MODE=waitlist` in Vercel / `.env.local` to deploy the
 * waitlist landing experience and gate auth/dashboard routes.
 * Set `NEXT_PUBLIC_APP_MODE=app` (or leave unset) for the full Drawply app.
 */
export function getAppMode(): AppReleaseMode {
  const raw = (process.env.NEXT_PUBLIC_APP_MODE ?? "app").trim().toLowerCase();
  return raw === "waitlist" ? "waitlist" : "app";
}

export function isWaitlistMode(): boolean {
  return getAppMode() === "waitlist";
}

export function isAppMode(): boolean {
  return getAppMode() === "app";
}
