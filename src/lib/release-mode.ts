export type AppReleaseMode = "app" | "waitlist";

/**
 * Branch-level default release mode:
 * - On `dev` (and `main`), keep "app" so the full workspace runs locally.
 * - On `prod`, set DEFAULT_RELEASE_MODE to "waitlist" so production shows Coming Soon + Waitlist.
 *
 * Can be overridden at build/runtime via NEXT_PUBLIC_APP_MODE ("waitlist" | "app").
 */
export const DEFAULT_RELEASE_MODE: AppReleaseMode = "app";

export function getAppReleaseMode(): AppReleaseMode {
  const envMode = process.env.NEXT_PUBLIC_APP_MODE?.trim().toLowerCase();
  if (envMode === "waitlist") return "waitlist";
  if (envMode === "app") return "app";
  return DEFAULT_RELEASE_MODE;
}

export const IS_WAITLIST_MODE = getAppReleaseMode() === "waitlist";
