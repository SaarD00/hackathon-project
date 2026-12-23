import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const join = mutation({
  args: {
    email: v.string(),
    name: v.optional(v.string()),
    role: v.optional(v.string()),
    source: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const normalizedEmail = args.email.trim().toLowerCase();
    if (!normalizedEmail || normalizedEmail.length > 254 || !EMAIL_REGEX.test(normalizedEmail)) {
      throw new Error("Please enter a valid email address.");
    }

    const existing = await ctx.db
      .query("waitlist")
      .withIndex("by_email", (q) => q.eq("email", normalizedEmail))
      .first();

    const allEntries = await ctx.db
      .query("waitlist")
      .withIndex("by_createdAt")
      .collect();

    if (existing) {
      const idx = allEntries.findIndex((entry) => entry._id === existing._id);
      return {
        ok: true as const,
        alreadyJoined: true,
        position: idx >= 0 ? idx + 1 : allEntries.length,
        total: allEntries.length,
      };
    }

    const cleanName = args.name?.trim().slice(0, 80) || undefined;
    const cleanRole = args.role?.trim().slice(0, 60) || undefined;
    const cleanSource = args.source?.trim().slice(0, 40) || "landing";

    await ctx.db.insert("waitlist", {
      email: normalizedEmail,
      name: cleanName,
      role: cleanRole,
      source: cleanSource,
      createdAt: Date.now(),
    });

    const total = allEntries.length + 1;
    return {
      ok: true as const,
      alreadyJoined: false,
      position: total,
      total,
    };
  },
});

export const getCount = query({
  args: {},
  handler: async (ctx) => {
    const entries = await ctx.db.query("waitlist").collect();
    return { count: entries.length };
  },
});
