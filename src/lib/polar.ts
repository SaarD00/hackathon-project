import { createPolar } from "@polar-sh/sdk/2026-10";
import {
  buildDrawplyProductsMap,
  resolveCatalogProduct,
  type CatalogProductEntry,
} from "@/lib/billing/catalog";

if (typeof window !== "undefined") {
  throw new Error("src/lib/polar.ts is server-only and must never be imported in client code.");
}

export type PolarEnvironment = "sandbox" | "production";

export function getPolarEnvironment(): PolarEnvironment {
  const raw = (process.env.POLAR_ENV ?? "sandbox").trim().toLowerCase();
  return raw === "production" ? "production" : "sandbox";
}

let cachedPolar: ReturnType<typeof createPolar> | null = null;
let cachedTokenKey = "";

/**
 * Returns the server-side Polar `2026-10` SDK client.
 * Defaults to `"sandbox"` unless `POLAR_ENV=production` is set.
 */
export function getPolarClient() {
  const accessToken = process.env.POLAR_ACCESS_TOKEN?.trim();
  if (!accessToken) {
    throw new Error("Missing POLAR_ACCESS_TOKEN in server environment.");
  }

  const environment = getPolarEnvironment();
  const cacheKey = `${environment}:${accessToken}`;
  if (!cachedPolar || cachedTokenKey !== cacheKey) {
    cachedPolar = createPolar({
      accessToken,
      environment,
    });
    cachedTokenKey = cacheKey;
  }
  return cachedPolar;
}

/**
 * Convenience proxy matching `polar` export when `POLAR_ACCESS_TOKEN` is configured,
 * without crashing Next.js build-time module evaluation when env vars are empty.
 */
export const polar = new Proxy({} as ReturnType<typeof createPolar>, {
  get(_target, prop, receiver) {
    const client = getPolarClient();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

/**
 * Configured Polar product catalog in integer sub-credits (4x display multiplier: 25 sub = 1 display cr):
 * - creator ($12/mo, $120/yr): 15,000 sub (600 display cr), rollover 30,000 sub (1,200 cr)
 * - pro     ($25/mo, $240/yr): 35,000 sub (1,400 display cr), rollover 70,000 sub (2,800 cr)
 * - studio  ($59/mo, $588/yr): 90,000 sub (3,600 display cr), rollover 180,000 sub (7,200 cr)
 * - topup_60  ($12): 15,000 sub (600 display cr)
 * - topup_200 ($30): 45,000 sub (1,800 display cr)
 */
export const DRAWPLY_PRODUCTS: Record<string, CatalogProductEntry> = new Proxy(
  {} as Record<string, CatalogProductEntry>,
  {
    get(_target, prop: string) {
      return buildDrawplyProductsMap()[prop];
    },
    ownKeys() {
      return Reflect.ownKeys(buildDrawplyProductsMap());
    },
    getOwnPropertyDescriptor(_target, prop: string) {
      const map = buildDrawplyProductsMap();
      if (prop in map) {
        return {
          enumerable: true,
          configurable: true,
          value: map[prop],
        };
      }
      return undefined;
    },
  }
);

export { buildDrawplyProductsMap, resolveCatalogProduct };
