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
    const email = args.email.trim().toLowerCase();
    if (!email || email.length > 160 || !EMAIL_REGEX.test(email)) {
      throw new Error("Please enter a valid email address.");
    }

    const cleanName = args.name?.trim().slice(0, 80) || undefined;
    const cleanRole = args.role?.trim().slice(0, 60) || undefined;
    const cleanSource = args.source?.trim().slice(0, 60) || "prod-waitlist";

    const existing = await ctx.db
      .query("waitlist")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();

    if (existing) {
      if ((cleanName && !existing.name) || (cleanRole && !existing.role)) {
        await ctx.db.patch(existing._id, {
          ...(cleanName ? { name: cleanName } : {}),
          ...(cleanRole ? { role: cleanRole } : {}),
        });
      }
      const ahead = await ctx.db
        .query("waitlist")
        .withIndex("by_createdAt", (q) => q.lte("createdAt", existing.createdAt))
        .collect();
      return {
        status: "already_joined" as const,
        position: Math.max(1, ahead.length),
      };
    }

    await ctx.db.insert("waitlist", {
      email,
      name: cleanName,
      role: cleanRole,
      source: cleanSource,
      createdAt: Date.now(),
    });

    const all = await ctx.db.query("waitlist").collect();
    return {
      status: "joined" as const,
      position: all.length,
    };
  },
});

export const getStats = query({
  args: {},
  handler: async (ctx) => {
    const entries = await ctx.db.query("waitlist").collect();
    return {
      count: entries.length,
    };
  },
});
