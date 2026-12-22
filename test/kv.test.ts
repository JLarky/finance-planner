import assert from "node:assert/strict";
import test from "node:test";
import { KV_NAMESPACE, kvKey, openKv } from "../app/data/kv.ts";

void test("Finance Planner KV keys use an app-specific namespace", () => {
  assert.equal(KV_NAMESPACE, "finance-planner");
  assert.deepEqual(kvKey("user", "example"), ["finance-planner", "user", "example"]);
});

void test("D1 adapter stores JSON values under encoded array keys", async () => {
  const rows = new Map<string, string>();
  const db = {
    prepare(query: string) {
      let bound: unknown[] = [];
      const statement = {
        bind(...values: unknown[]) {
          bound = values;
          return statement;
        },
        async first<T>() {
          if (!query.startsWith("SELECT")) return null;
          const value = rows.get(String(bound[0]));
          return (value == null ? null : { value }) as T | null;
        },
        async run() {
          if (query.startsWith("INSERT")) rows.set(String(bound[0]), String(bound[1]));
          if (query.startsWith("DELETE")) rows.delete(String(bound[0]));
        },
      };
      return statement;
    },
  };
  (globalThis as { __env__?: { DB: typeof db } }).__env__ = { DB: db };
  try {
    const kv = await openKv();
    assert.ok(kv);
    await kv.set(kvKey("user", "example"), { id: "example" });
    assert.deepEqual((await kv.get<{ id: string }>(kvKey("user", "example"))).value, {
      id: "example",
    });
    await kv.delete?.(kvKey("user", "example"));
    assert.equal((await kv.get(kvKey("user", "example"))).value, null);
  } finally {
    delete (globalThis as { __env__?: unknown }).__env__;
  }
});
