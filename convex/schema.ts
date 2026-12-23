import { defineSchema, defineTable } from "convex/server";
import { authTables } from "@convex-dev/auth/server";
import {v} from "convex/values"
 
const schema = defineSchema({
  ...authTables,
  // Your other tables...
  subscriptions: defineTable({
    userId: v.id('users'),
    polarCustomerId: v.optional(v.string()),
    polarSubscriptionId: v.optional(v.string()),
    productId: v.optional(v.string()),
    priceId: v.optional(v.string()),
    planCode: v.optional(
      v.union(
        v.literal("free"),
        v.literal("creator"),
        v.literal("pro"),
        v.literal("studio"),
        v.string()
      )
    ),
    status: v.string(),
    currentPeriodEnd: v.optional(v.number()),
    trialEndsAt: v.optional(v.number()),
    cancelAt: v.optional(v.number()),
    canceledAt: v.optional(v.number()),
    seats: v.optional(v.number()),
    metadata: v.optional(v.any()),
    creditsBalance: v.number(),
    topUpBalance: v.optional(v.number()),
    creditsGrantPerPeriod: v.number(),
    creditsRolloverLimit: v.number(),
    lastGrantCursor: v.optional(v.string()),
    updatedAt: v.optional(v.number()),
  })
    .index("by_userId", ["userId"])
    .index("by_polarSubscriptionId", ["polarSubscriptionId"])
    .index("by_polarCustomerId", ["polarCustomerId"])
    .index("by_status", ["status"]),
    
  credits_ledger: defineTable({
    userId: v.id('users'),
    subscriptionId: v.id('subscriptions'),
    amount: v.number(),
    type: v.string(), 
    reason: v.optional(v.string()),
    idempotencyKey: v.optional(v.string()),
    meta: v.optional(v.any()),
  })
  .index('by_subscriptionId', ['subscriptionId'])
  .index("by_userId", ["userId"])
  .index("by_idempotencyKey", ["idempotencyKey"]),

  creditsLedger: defineTable({
    userId: v.id("users"),
    subscriptionId: v.optional(v.id("subscriptions")),
    amount: v.number(),
    deltaMonthly: v.number(),
    deltaTopUp: v.number(),
    type: v.union(
      v.literal("grant"),
      v.literal("topup"),
      v.literal("consume"),
      v.literal("settle"),
      v.literal("refund"),
      v.literal("revoke")
    ),
    reason: v.optional(v.string()),
    idempotencyKey: v.string(),
    meta: v.optional(v.any()),
    createdAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_idempotencyKey", ["idempotencyKey"]),

  projects: defineTable({
    userId: v.id("users"),
    name: v.string(),
    description: v.optional(v.string()),
    styleGuide: v.optional(v.string()),
    sketchesData: v.any(),
    viewportData: v.optional(v.any()),
    thumbnail: v.optional(v.string()),
    moodBoardImages: v.optional(v.array(v.string())),
    inspirationImages: v.optional(v.array(v.string())),
    lastModified: v.number(), 
    createdAt: v.number(), 
    isPublic: v.optional(v.boolean()), 
    tags: v.optional(v.array(v.string())), 
    projectNumber: v.number(), 
    hasExportedWithAI: v.optional(v.boolean()),

  }).index('by_userId', ["userId"]),

  project_counters: defineTable({
    userId: v.id("users"),
    nextProjectNumber: v.number()
  }).index('by_userId', ["userId"]),

  chat_messages: defineTable({
    projectId: v.id("projects"),
    userId: v.id("users"),
    role: v.union(v.literal("user"), v.literal("assistant")),
    content: v.string(),
    timestamp: v.number(),
    model: v.optional(v.union(v.literal("3.1 Pro"), v.literal("3 Flash"))),
    shapeId: v.optional(v.string()),
    shapeLabel: v.optional(v.string()),
    status: v.optional(
      v.union(v.literal("pending"), v.literal("done"), v.literal("error"))
    ),
  })
    .index("by_projectId", ["projectId"])
    .index("by_projectId_timestamp", ["projectId", "timestamp"]),

  aiGenerations: defineTable({
    projectId: v.optional(v.id("projects")),
    userId: v.optional(v.id("users")),
    model: v.string(),
    stage: v.string(),
    mode: v.string(),
    routeReason: v.string(),
    inputTokens: v.number(),
    outputTokens: v.number(),
    thinkingTokens: v.number(),
    cachedTokens: v.number(),
    latencyMs: v.number(),
    validationPassed: v.boolean(),
    escalated: v.boolean(),
    status: v.string(),
    refunded: v.boolean(),
    simulatedCostUsd: v.number(),
    simulatedCredits: v.number(),
    billingEnabled: v.boolean(),
    interactionId: v.optional(v.string()),
    errorCode: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_createdAt", ["createdAt"])
    .index("by_projectId", ["projectId"]),

  aiRateLimits: defineTable({
    bucketKey: v.string(),
    count: v.number(),
    expiresAt: v.number(),
  }).index("by_bucketKey", ["bucketKey"]),

  waitlist: defineTable({
    email: v.string(),
    name: v.optional(v.string()),
    role: v.optional(v.string()),
    source: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_email", ["email"])
    .index("by_createdAt", ["createdAt"]),

});
 
export default schema;