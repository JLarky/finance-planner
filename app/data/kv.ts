import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export type Kv = {
  get<T>(key: readonly string[]): Promise<{ value: T | null }>;
  set(key: readonly string[], value: unknown): Promise<unknown>;
  delete?(key: readonly string[]): Promise<unknown>;
};
export const KV_NAMESPACE = "finance-planner";
export function kvKey(...parts: string[]): readonly string[] {
  return [KV_NAMESPACE, ...parts];
}
type DenoLike = { openKv(url?: string): Promise<Kv> };
type D1Prepared = {
  bind(...values: unknown[]): D1Prepared;
  first<T>(): Promise<T | null>;
  run(): Promise<unknown>;
};
type D1Like = { prepare(query: string): D1Prepared };
type CloudflareEnv = { DB?: D1Like };

function localStorePath(): string {
  if (process.env.FINANCE_PLANNER_DATA_PATH)
    return path.resolve(process.cwd(), process.env.FINANCE_PLANNER_DATA_PATH);
  try {
    return path.join(
      path.dirname(fileURLToPath(import.meta.url)),
      "../../data/app-store.local.json",
    );
  } catch {
    return path.join(process.cwd(), "data/app-store.local.json");
  }
}

function encodeKvKey(key: readonly string[]): string {
  return JSON.stringify(key);
}

function d1Kv(db: D1Like): Kv {
  let ready: Promise<unknown> | undefined;
  const ensure = () =>
    (ready ??= db
      .prepare("CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL)")
      .run());
  return {
    async get<T>(key: readonly string[]) {
      await ensure();
      const row = await db
        .prepare("SELECT value FROM kv WHERE key = ?")
        .bind(encodeKvKey(key))
        .first<{ value: string }>();
      return { value: row ? (JSON.parse(row.value) as T) : null };
    },
    async set(key: readonly string[], value: unknown) {
      await ensure();
      await db
        .prepare(
          "INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        )
        .bind(encodeKvKey(key), JSON.stringify(value))
        .run();
    },
    async delete(key: readonly string[]) {
      await ensure();
      await db.prepare("DELETE FROM kv WHERE key = ?").bind(encodeKvKey(key)).run();
    },
  };
}

function cloudflareD1(): D1Like | null {
  const env = (globalThis as { __env__?: CloudflareEnv }).__env__;
  return env?.DB ?? null;
}

export async function openKv(): Promise<Kv | null> {
  const deno = (globalThis as { Deno?: DenoLike }).Deno;
  if (deno?.openKv) return deno.openKv(process.env.DENO_KV_URL);
  const db = cloudflareD1();
  return db ? d1Kv(db) : null;
}
export type LocalStore = { users: Record<string, UserLike> };
export type UserLike = Record<string, unknown>;
export async function readLocal(): Promise<LocalStore> {
  try {
    return JSON.parse(await readFile(localStorePath(), "utf8")) as LocalStore;
  } catch {
    return { users: {} };
  }
}
export async function writeLocal(store: LocalStore) {
  const localPath = localStorePath();
  await mkdir(path.dirname(localPath), { recursive: true });
  await writeFile(localPath, `${JSON.stringify(store, null, 2)}\n`, "utf8");
}
