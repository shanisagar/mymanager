// @vitest-environment node
import { beforeEach, expect, test } from "vitest";
import { addUser, fixture, newDb, type Db, type Fx } from "./helpers";

let db: Db;
let f: Fx;
let guest: string, guest2: string, newtId: string, token: string;
const one = async <T>(sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows[0];

beforeEach(async () => {
  db = await newDb(); f = await fixture(db);
  guest = await addUser(db, "guest"); guest2 = await addUser(db, "guest2");
  await db.as(f.mgrA);
  newtId = (await one<{ id: string }>("insert into tenants(property_id,unit_id,name) values ($1,$2,'Newt') returning id", [f.propA, f.unit1])).id;
  token = (await one<{ token: string }>("insert into invites(property_id,tenant_id,role) values ($1,$2,'tenant') returning token", [f.propA, newtId])).token;
});

test("accept_invite creates a tenant membership and links tenants.user_id", async () => {
  await db.as(guest);
  expect((await one<{ p: string }>("select accept_invite($1) p", [token])).p).toBe(f.propA);
  expect(await one("select role, unit_id from memberships where user_id=$1", [guest])).toEqual({ role: "tenant", unit_id: f.unit1 });
  expect((await one<{ user_id: string }>("select user_id from tenants where id=$1", [newtId])).user_id).toBe(guest);
});

test("second use of the same token fails and creates no second membership", async () => {
  await db.as(guest);
  await db.query("select accept_invite($1)", [token]);
  await db.as(guest2);
  await expect(db.query("select accept_invite($1)", [token])).rejects.toThrow(/already used/);
  await db.exec("reset role");
  expect((await one<{ n: number }>("select count(*)::int n from memberships where user_id=$1", [guest2])).n).toBe(0);
});

test("expired token fails", async () => {
  await db.exec("reset role");
  await db.query("update invites set expires_at = now() - interval '1 day'");
  await db.as(guest);
  await expect(db.query("select accept_invite($1)", [token])).rejects.toThrow(/expired/);
});

test("unknown token fails", async () => {
  await db.as(guest);
  await expect(db.query("select accept_invite('nope')")).rejects.toThrow(/invalid/);
});

test("a tenant invite gives no access to another property", async () => {
  await db.as(guest);
  await db.query("select accept_invite($1)", [token]);
  expect((await db.query("select * from properties where id=$1", [f.propB])).rows).toHaveLength(0);
});

test("a manager can invite tenants, cleaners and other managers, but not an owner", async () => {
  await db.as(f.mgrA);
  for (const role of ["tenant", "cleaner", "manager"]) {
    await db.query("insert into invites(property_id,tenant_id,role) values ($1,$2,$3)", [f.propA, role === "tenant" ? newtId : null, role]);
  }
  await expect(db.query("insert into invites(property_id,role) values ($1,'owner')", [f.propA])).rejects.toThrow();
});

test("an owner, cleaner or tenant cannot create invites", async () => {
  for (const u of [f.owner, f.cleaner, f.tenantB]) {
    await db.as(u);
    await expect(db.query("insert into invites(property_id,role) values ($1,'cleaner')", [f.propA])).rejects.toThrow();
  }
});

test("a manager cannot invite into a property they do not manage", async () => {
  await db.as(f.mgrB);
  await expect(db.query("insert into invites(property_id,role) values ($1,'cleaner')", [f.propA])).rejects.toThrow();
});

test("a super admin can create an owner invite, and accepting it makes a view-only owner", async () => {
  await db.as(f.admin);
  const t = (await one<{ token: string }>("insert into invites(property_id,role) values ($1,'owner') returning token", [f.propA])).token;
  await db.as(guest);
  await db.query("select accept_invite($1)", [t]);
  expect((await one<{ role: string }>("select role from memberships where user_id=$1", [guest])).role).toBe("owner");
  await expect(db.query("insert into units(property_id,label) values ($1,'Q')", [f.propA])).rejects.toThrow();
});

test("a manager invite makes a manager who can then add units", async () => {
  await db.as(f.mgrA);
  const t = (await one<{ token: string }>("insert into invites(property_id,role) values ($1,'manager') returning token", [f.propA])).token;
  await db.as(guest);
  await db.query("select accept_invite($1)", [t]);
  await db.query("insert into units(property_id,label) values ($1,'1Z')", [f.propA]);
});

test("a signed-out caller cannot accept", async () => {
  await db.as(null);
  await expect(db.query("select accept_invite($1)", [token])).rejects.toThrow();
});

test("an invite naming a tenant from another property is rejected", async () => {
  await db.as(f.mgrA);
  const bad = (await one<{ token: string }>("insert into invites(property_id,tenant_id,role) values ($1,$2,'tenant') returning token", [f.propA, f.bobId])).token;
  await db.as(guest);
  await expect(db.query("select accept_invite($1)", [bad])).rejects.toThrow(/invalid/);
  await db.exec("reset role");
  expect((await db.query("select * from memberships where user_id=$1", [guest])).rows).toHaveLength(0);
  expect((await one<{ user_id: string | null }>("select user_id from tenants where id=$1", [f.bobId])).user_id).toBeNull();
});
