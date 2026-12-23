import assert from "node:assert/strict";
import test from "node:test";
import { resolveWebAuthnRequest } from "../app/utils/passkeys.ts";

void test("passkey origins allow localhost and lazilycomputed hosts", () => {
  assert.deepEqual(resolveWebAuthnRequest(new Request("http://localhost:4576/login")), {
    origin: "http://localhost:4576",
    rpID: "localhost",
  });
  assert.deepEqual(
    resolveWebAuthnRequest(new Request("https://finances.lazilycomputed.com/login")),
    {
      origin: "https://finances.lazilycomputed.com",
      rpID: "finances.lazilycomputed.com",
    },
  );
  assert.deepEqual(
    resolveWebAuthnRequest(
      new Request("https://rename-production-finance-planner.jlarky.workers.dev/login"),
    ),
    {
      origin: "https://rename-production-finance-planner.jlarky.workers.dev",
      rpID: "rename-production-finance-planner.jlarky.workers.dev",
    },
  );
  assert.deepEqual(
    resolveWebAuthnRequest(
      new Request("https://remove-deno-finance-planner-spike.jlarky.workers.dev/login"),
    ),
    {
      origin: "https://remove-deno-finance-planner-spike.jlarky.workers.dev",
      rpID: "remove-deno-finance-planner-spike.jlarky.workers.dev",
    },
  );
});

void test("passkey origins reject workers.dev, the old Deno host, and unrelated hosts", () => {
  assert.equal(
    resolveWebAuthnRequest(new Request("https://finance-planner.jlarky.workers.dev/login")),
    null,
  );
  assert.equal(
    resolveWebAuthnRequest(new Request("https://other-worker.jlarky.workers.dev/login")),
    null,
  );
  assert.equal(
    resolveWebAuthnRequest(new Request("https://finance-planner.jlarky.deno.net/login")),
    null,
  );
  assert.equal(resolveWebAuthnRequest(new Request("https://example.com/login")), null);
});
