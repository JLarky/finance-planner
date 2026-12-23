import assert from "node:assert/strict";
import test from "node:test";
import { bindUserSession, sessionSecret, userId } from "../app/middleware/auth-session.ts";

void test("session identity is bound to its exact hostname", () => {
  const values = new Map<string, unknown>();
  const state = {
    get: (key: string) => values.get(key),
    set: (key: string, value: unknown) => values.set(key, value),
  };
  bindUserSession(state, new Request("https://finance-planner.example/app"), "user-1");

  assert.equal(userId(state, new Request("https://finance-planner.example/app")), "user-1");
  assert.equal(userId(state, new Request("https://finance-planner-preview.example/app")), null);
});

void test("production requires SESSION_SECRET", () => {
  const previousSecret = process.env.SESSION_SECRET;
  const previousNodeEnv = process.env.NODE_ENV;
  delete process.env.SESSION_SECRET;
  process.env.NODE_ENV = "production";
  try {
    assert.throws(() => sessionSecret(), /SESSION_SECRET is required in production/);
  } finally {
    if (previousSecret == null) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = previousSecret;
    if (previousNodeEnv == null) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  }
});
