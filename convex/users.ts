import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { query } from "./_generated/server";

function assertInternalBillingSecret(provided: string): void {
  const expected = process.env.INTERNAL_BILLING_SECRET?.trim();
  if (!expected || !provided || provided.length !== expected.length) {
    throw new Error("Unauthorized billing access.");
  }
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ provided.charCodeAt(i);
  }
  if (diff !== 0) {
    throw new Error("Unauthorized billing access.");
  }
}

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    return await ctx.db.get(userId);
  },
});

/**
 * Server-only email -> userId lookup guarded by `INTERNAL_BILLING_SECRET`.
 * Normalizes `email.trim().toLowerCase()` and prevents public user enumeration.
 */
export const getUserIdByEmail = query({
  args: {
    email: v.string(),
    serverSecret: v.string(),
  },
  handler: async (ctx, { email, serverSecret }) => {
    assertInternalBillingSecret(serverSecret);

    const normalized = email.trim().toLowerCase();
    if (!normalized) return null;

    // 1. Try exact indexed match first (authTables defines `email` index on `users`)
    const exact = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", normalized))
      .first();
    if (exact) return exact._id;

    // 2. Fallback scan in case existing user row stored mixed-case email
    const allUsers = await ctx.db.query("users").collect();
    const matched = allUsers.find(
      (u) => typeof u.email === "string" && u.email.trim().toLowerCase() === normalized
    );
    return matched ? matched._id : null;
  },
});
