// @vitest-environment node
import { beforeEach, expect, test } from "vitest";
import { fixture, newDb, type Db, type Fx } from "./helpers";

let db: Db;
let f: Fx;
beforeEach(async () => { db = await newDb(); f = await fixture(db); });
const count = async (t: string) => Number((await db.query<{ n: string }>(`select count(*) n from ${t}`)).rows[0].n);

test("super admin sees every property, unit, membership and profile", async () => {
  await db.as(f.admin);
  expect(await count("properties")).toBe(2);
  expect(await count("units")).toBe(3);
  expect(await count("memberships")).toBe(7);
  expect(await count("profiles")).toBe(8);
});

test("super admin can edit any property, add units, and delete a property", async () => {
  await db.as(f.admin);
  await db.query("update properties set name='Renamed' where id=$1", [f.propB]);
  await db.query("insert into units(property_id,label) values ($1,'B2')", [f.propB]);
  await db.as(f.mgrB);
  expect((await db.query<{ name: string }>("select name from properties")).rows[0].name).toBe("Renamed");
  await db.as(f.admin);
  expect((await db.query("delete from properties where id=$1 returning id", [f.propB])).rows).toHaveLength(1);
});

test("nobody can make themselves super admin", async () => {
  await db.as(f.mgrA);
  await expect(db.query("insert into super_admins(user_id) values ($1)", [f.mgrA])).rejects.toThrow();
  expect((await db.query<{ s: boolean }>("select is_super_admin() s")).rows[0].s).toBe(false);
  await db.as(f.admin);
  expect((await db.query<{ s: boolean }>("select is_super_admin() s")).rows[0].s).toBe(true);
});

test("admin_overview is refused for everyone but a super admin", async () => {
  for (const u of [f.mgrA, f.owner, f.tenantB, f.stranger]) {
    await db.as(u);
    await expect(db.query("select admin_overview()")).rejects.toThrow(/not allowed/);
  }
});

test("admin_overview lists every property with managers, owners, unit and tenant counts", async () => {
  await db.as(f.admin);
  type O = { name: string; units: number; managers: { name: string; email: string }[]; owners: { name: string }[]; tenants: { name: string; unit: string; joined: boolean }[] };
  const o = (await db.query<{ o: O[] }>("select admin_overview() o")).rows[0].o;
  expect(o.map((p) => p.name)).toEqual(["Block A", "Block B"]);
  const a = o[0], b = o[1];
  expect(a.units).toBe(2);
  expect(a.managers.map((m) => m.name)).toEqual(["mgrA"]);
  expect(a.managers[0].email).toBe("mgrA@x.test");
  expect(a.owners.map((m) => m.name)).toEqual(["owner"]);
  expect(a.tenants).toEqual([{ id: expect.any(String), name: "Tina", unit: "1A", joined: true }, { id: expect.any(String), name: "Tom", unit: "1B", joined: true }]);
  expect(b.managers.map((m) => m.name).sort()).toEqual(["dual", "mgrB"]);
  expect(b.tenants.map((t) => [t.name, t.joined])).toEqual([["Bob", false]]);
});
