import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const getMessages = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const project = await ctx.db.get(projectId);
    if (!project) throw new Error("Project not found");

    if (project.userId !== userId && !project.isPublic) {
      throw new Error("Access denied");
    }

    const messages = await ctx.db
      .query("chat_messages")
      .withIndex("by_projectId_timestamp", (q) => q.eq("projectId", projectId))
      .order("asc")
      .collect();

    return messages.map((m) => ({
      _id: m._id,
      role: m.role,
      content: m.content,
      timestamp: m.timestamp,
      model: m.model,
      shapeId: m.shapeId,
      shapeLabel: m.shapeLabel,
      status: m.status,
    }));
  },
});

export const addMessage = mutation({
  args: {
    projectId: v.id("projects"),
    role: v.union(v.literal("user"), v.literal("assistant")),
    content: v.string(),
    timestamp: v.number(),
    model: v.optional(v.union(v.literal("3.1 Pro"), v.literal("3 Flash"))),
    shapeId: v.optional(v.string()),
    shapeLabel: v.optional(v.string()),
    status: v.optional(
      v.union(v.literal("pending"), v.literal("done"), v.literal("error"))
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const project = await ctx.db.get(args.projectId);
    if (!project) throw new Error("Project not found");
    if (project.userId !== userId) throw new Error("Access denied");

    const messageId = await ctx.db.insert("chat_messages", {
      projectId: args.projectId,
      userId,
      role: args.role,
      content: args.content,
      timestamp: args.timestamp,
      model: args.model,
      shapeId: args.shapeId,
      shapeLabel: args.shapeLabel,
      status: args.status,
    });

    return messageId;
  },
});

export const updateMessage = mutation({
  args: {
    messageId: v.id("chat_messages"),
    content: v.optional(v.string()),
    status: v.optional(
      v.union(v.literal("pending"), v.literal("done"), v.literal("error"))
    ),
    shapeId: v.optional(v.string()),
    shapeLabel: v.optional(v.string()),
  },
  handler: async (ctx, { messageId, content, status, shapeId, shapeLabel }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const existing = await ctx.db.get(messageId);
    if (!existing) throw new Error("Message not found");
    if (existing.userId !== userId) throw new Error("Access denied");

    const patch: {
      content?: string;
      status?: "pending" | "done" | "error";
      shapeId?: string;
      shapeLabel?: string;
    } = {};

    if (content !== undefined) patch.content = content;
    if (status !== undefined) patch.status = status;
    if (shapeId !== undefined) patch.shapeId = shapeId;
    if (shapeLabel !== undefined) patch.shapeLabel = shapeLabel;

    await ctx.db.patch(messageId, patch);
    return { success: true };
  },
});

export const clearMessages = mutation({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const project = await ctx.db.get(projectId);
    if (!project) throw new Error("Project not found");
    if (project.userId !== userId) throw new Error("Access denied");

    const messages = await ctx.db
      .query("chat_messages")
      .withIndex("by_projectId", (q) => q.eq("projectId", projectId))
      .collect();

    await Promise.all(messages.map((m) => ctx.db.delete(m._id)));
    return { deleted: messages.length };
  },
});
