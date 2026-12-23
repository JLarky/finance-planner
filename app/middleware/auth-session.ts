import { createCookie } from "remix/cookie";
import { session } from "remix/middleware/session";
import { createCookieSessionStorage } from "remix/session-storage/cookie";

const LOCAL_DEV_SESSION_SECRET = "finance-planner-local-session-secret";
const storage = createCookieSessionStorage();

function onDenoDeploy(): boolean {
  return Boolean(process.env.DENO_DEPLOYMENT_ID || (globalThis as { Deno?: unknown }).Deno);
}

export function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret) return secret;
  // Deno preview warmup has no SESSION_SECRET in some Deploy contexts. Keep the
  // previous fallback there so the still-live Deno app can boot. Cloudflare
  // production still fails closed.
  if (process.env.NODE_ENV === "production" && !onDenoDeploy())
    throw new Error("SESSION_SECRET is required in production");
  return LOCAL_DEV_SESSION_SECRET;
}

function sessionCookie() {
  return createCookie("__finance_planner_session", {
    secrets: [sessionSecret()],
    httpOnly: true,
    sameSite: "Lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}

export function authSession() {
  return ((context, next) => session(sessionCookie(), storage)(context, next)) as ReturnType<
    typeof session
  >;
}
export function devAuthEnabled(): boolean {
  return (
    process.env.DEV_AUTH_BYPASS === "1" &&
    process.env.NODE_ENV !== "production" &&
    !process.env.DENO_DEPLOYMENT_ID
  );
}
export function userId(state: { get(key: string): unknown }, request?: Request): string | null {
  if (request) {
    const boundHost = state.get("sessionHost");
    if (typeof boundHost !== "string" || boundHost !== new URL(request.url).host) return null;
  }
  const value = state.get("userId");
  return typeof value === "string" && value ? value : null;
}
export function bindUserSession(
  state: { set(key: string, value: unknown): void },
  request: Request,
  id: string,
): void {
  state.set("userId", id);
  state.set("sessionHost", new URL(request.url).host);
}
export type Challenge = {
  kind: "register" | "login" | "invite";
  challenge: string;
  userId?: string;
  inviteId?: string;
};
export function setChallenge(state: { set(k: string, v: unknown): void }, value: Challenge) {
  state.set("challenge", value);
}
export function takeChallenge(state: {
  get(k: string): unknown;
  unset(k: string): void;
}): Challenge | null {
  const value = state.get("challenge");
  state.unset("challenge");
  if (!value || typeof value !== "object") return null;
  const r = value as Record<string, unknown>;
  return (r.kind === "register" || r.kind === "login" || r.kind === "invite") &&
    typeof r.challenge === "string"
    ? {
        kind: r.kind,
        challenge: r.challenge,
        userId: typeof r.userId === "string" ? r.userId : undefined,
        inviteId: typeof r.inviteId === "string" ? r.inviteId : undefined,
      }
    : null;
}
