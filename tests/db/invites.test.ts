// @vitest-environment node
import { beforeEach, expect, test } from "vitest";
import { addUser, newDb, type Db } from "./helpers";

let db: Db;
let owner: string, other: string, guest: string, guest2: string, mgr: string;
let propA: string, propB: string, unit1: string, tenantId: string, token: string;
const one = async <T>(sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows[0];

beforeEach(async () => {
  db = await newDb(3);
  owner = await addUser(db, "owner"); other = await addUser(db, "other");
  guest = await addUser(db, "guest"); guest2 = await addUser(db, "guest2"); mgr = await addUser(db, "mgr");
  await db.as(owner);
  propA = (await one<{ id: string }>("select create_property('A','a') id")).id;
  unit1 = (await one<{ id: string }>("insert into units(property_id,label) values ($1,'1A') returning id", [propA])).id;
  tenantId = (await one<{ id: string }>("insert into tenants(property_id,unit_id,name) values ($1,$2,'Tina') returning id", [propA, unit1])).id;
  token = (await one<{ token: string }>("insert into invites(property_id,tenant_id,role) values ($1,$2,'tenant') returning token", [propA, tenantId])).token;
  await db.as(other);
  propB = (await one<{ id: string }>("select create_property('B','b') id")).id;
  await db.exec("reset role");
  await db.query("insert into memberships(property_id,user_id,role) values ($1,$2,'manager')", [propA, mgr]);
});

test("accept_invite creates a tenant membership and links tenants.user_id", async () => {
  await db.as(guest);
  const r = await one<{ p: string }>("select accept_invite($1) p", [token]);
  expect(r.p).toBe(propA);
  const m = await one<{ role: string; unit_id: string }>("select role, unit_id from memberships where user_id=$1", [guest]);
  expect(m).toEqual({ role: "tenant", unit_id: unit1 });
  const t = await one<{ user_id: string }>("select user_id from tenants where id=$1", [tenantId]);
  expect(t.user_id).toBe(guest);
});

test("second use of the same token fails and creates no second membership", async () => {
  await db.as(guest);
  await db.query("select accept_invite($1)", [token]);
  await db.as(guest2);
  await expect(db.query("select accept_invite($1)", [token])).rejects.toThrow(/already used/);
  await db.exec("reset role");
  expect((await one<{ n: number }>("select count(*)::int n from memberships where property_id=$1 and role='tenant'", [propA])).n).toBe(1);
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

test("token for another property gives no access to this one", async () => {
  await db.as(guest);
  await db.query("select accept_invite($1)", [token]);
  expect((await db.query("select * from properties where id=$1", [propB])).rows).toHaveLength(0);
});

test("a manager can invite a tenant but not another manager", async () => {
  await db.as(mgr);
  await db.query("insert into invites(property_id,tenant_id,role) values ($1,$2,'tenant')", [propA, tenantId]);
  await expect(db.query("insert into invites(property_id,role) values ($1,'manager')", [propA])).rejects.toThrow();
  await db.as(owner);
  await db.query("insert into invites(property_id,role) values ($1,'manager')", [propA]);
});

test("a signed-out caller cannot accept", async () => {
  await db.as(null);
  await expect(db.query("select accept_invite($1)", [token])).rejects.toThrow();
});

test("an invite naming a tenant from another property is rejected", async () => {
  await db.as(other);
  const uB = (await one<{ id: string }>("insert into units(property_id,label) values ($1,'B1') returning id", [propB])).id;
  const tB = (await one<{ id: string }>("insert into tenants(property_id,unit_id,name) values ($1,$2,'Bob') returning id", [propB, uB])).id;
  await db.as(owner);
  const bad = (await one<{ token: string }>("insert into invites(property_id,tenant_id,role) values ($1,$2,'tenant') returning token", [propA, tB])).token;
  await db.as(guest);
  await expect(db.query("select accept_invite($1)", [bad])).rejects.toThrow(/invalid/);
  await db.exec("reset role");
  expect((await db.query("select * from memberships where user_id=$1", [guest])).rows).toHaveLength(0);
  expect((await one<{ user_id: string | null }>("select user_id from tenants where id=$1", [tB])).user_id).toBeNull();
});
