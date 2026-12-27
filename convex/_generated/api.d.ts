/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type * as aiTelemetry from "../aiTelemetry.js";
import type * as auth from "../auth.js";
import type * as chat from "../chat.js";
import type * as fullstack from "../fullstack.js";
import type * as http from "../http.js";
import type * as inspiration from "../inspiration.js";
import type * as lib_aiRouter from "../lib/aiRouter.js";
import type * as moodboard from "../moodboard.js";
import type * as projects from "../projects.js";
import type * as sandbox from "../sandbox.js";
import type * as subscription from "../subscription.js";
import type * as user from "../user.js";
import type * as users from "../users.js";
import type * as waitlist from "../waitlist.js";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  aiTelemetry: typeof aiTelemetry;
  auth: typeof auth;
  chat: typeof chat;
  fullstack: typeof fullstack;
  http: typeof http;
  inspiration: typeof inspiration;
  "lib/aiRouter": typeof lib_aiRouter;
  moodboard: typeof moodboard;
  projects: typeof projects;
  sandbox: typeof sandbox;
  subscription: typeof subscription;
  user: typeof user;
  users: typeof users;
  waitlist: typeof waitlist;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;
