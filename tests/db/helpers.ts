import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SHIM = `
create role anon nologin; create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;
`;

export type Db = PGlite & { as(userId: string | null): Promise<void> };

export async function newDb(upTo = 99): Promise<Db> {
  const db = new PGlite() as Db;
  await db.exec(SHIM);
  const dir = join(fileURLToPath(new URL(".", import.meta.url)), "../../supabase/migrations");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort().slice(0, upTo)) {
    await db.exec(readFileSync(join(dir, f), "utf8"));
  }
  db.as = async (userId) => {
    await db.exec("reset role");
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [userId ?? ""]);
    if (userId !== null) await db.exec("set role authenticated");
  };
  return db;
}

/** Inserts a login (as superuser) and returns its id. */
export async function addUser(db: Db, name: string): Promise<string> {
  await db.exec("reset role");
  const r = await db.query<{ id: string }>(
    "insert into auth.users(email, raw_user_meta_data) values ($1, $2) returning id",
    [`${name}@x.test`, JSON.stringify({ name })],
  );
  return r.rows[0].id;
}
