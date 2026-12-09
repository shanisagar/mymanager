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

export interface Fx {
  admin: string; owner: string; mgrA: string; mgrB: string; cleaner: string; dual: string; tenantB: string; stranger: string;
  propA: string; propB: string; unit1: string; unit2: string; unitB: string; tinaId: string; bobId: string;
}

/**
 * Standard world. Block A: owner (view-only), manager mgrA, cleaner, tenants dual (unit 1A) and tenantB (unit 1B).
 * Block B: manager mgrB, and `dual` is also its manager. `stranger` belongs nowhere. Only `admin` is a super admin.
 */
export async function fixture(db: Db): Promise<Fx> {
  const f = {} as Fx;
  for (const n of ["admin", "owner", "mgrA", "mgrB", "cleaner", "dual", "tenantB", "stranger"] as const) f[n] = await addUser(db, n);
  await db.exec("reset role");
  await db.query("insert into super_admins(user_id) values ($1)", [f.admin]);
  await db.as(f.admin);
  const id = async (sql: string, args: unknown[] = []) => (await db.query<{ id: string }>(sql, args)).rows[0].id;
  f.propA = await id("select create_property('Block A','1 Main St') id");
  f.propB = await id("select create_property('Block B','2 Side St') id");
  f.unit1 = await id("insert into units(property_id,label) values ($1,'1A') returning id", [f.propA]);
  f.unit2 = await id("insert into units(property_id,label) values ($1,'1B') returning id", [f.propA]);
  f.unitB = await id("insert into units(property_id,label) values ($1,'B1') returning id", [f.propB]);
  f.tinaId = await id("insert into tenants(property_id,unit_id,name,user_id) values ($1,$2,'Tina',$3) returning id", [f.propA, f.unit1, f.dual]);
  await db.query("insert into tenants(property_id,unit_id,name,user_id) values ($1,$2,'Tom',$3)", [f.propA, f.unit2, f.tenantB]);
  f.bobId = await id("insert into tenants(property_id,unit_id,name) values ($1,$2,'Bob') returning id", [f.propB, f.unitB]);
  await db.exec("reset role");
  const join = (p: string, u: string, role: string, unit: string | null = null) =>
    db.query("insert into memberships(property_id,user_id,role,unit_id) values ($1,$2,$3,$4)", [p, u, role, unit]);
  await join(f.propA, f.owner, "owner");
  await join(f.propA, f.mgrA, "manager");
  await join(f.propA, f.cleaner, "cleaner");
  await join(f.propA, f.dual, "tenant", f.unit1);
  await join(f.propA, f.tenantB, "tenant", f.unit2);
  await join(f.propB, f.mgrB, "manager");
  await join(f.propB, f.dual, "manager");
  return f;
}
