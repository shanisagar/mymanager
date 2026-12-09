// @vitest-environment node
import { beforeEach, expect, test } from "vitest";
import { addUser, fixture, newDb, type Db, type Fx } from "./helpers";

let db: Db;
let f: Fx;
beforeEach(async () => { db = await newDb(); f = await fixture(db); });

const count = async (table: string) => Number((await db.query<{ n: string }>(`select count(*) n from ${table}`)).rows[0].n);
const labels = async () => (await db.query<{ label: string }>("select label from units order by label")).rows.map((r) => r.label);

test("owner can see their property, units and tenants", async () => {
  await db.as(f.owner);
  expect(await count("properties")).toBe(1);
  expect(await count("units")).toBe(2);
  expect(await count("tenants")).toBe(2);
});

test("tenant sees only their own unit and tenant row, not a neighbour's", async () => {
  await db.as(f.tenantB);
  expect(await labels()).toEqual(["1B"]);
  expect((await db.query<{ name: string }>("select name from tenants")).rows.map((r) => r.name)).toEqual(["Tom"]);
  expect((await db.query("select * from units where id=$1", [f.unit1])).rows).toHaveLength(0);
});

test("user with no memberships sees zero rows", async () => {
  await db.as(f.stranger);
  for (const t of ["properties", "units", "tenants", "memberships", "invites"]) expect(await count(t)).toBe(0);
});

test("tenant in property A and manager in property B sees A's own unit and all of B", async () => {
  await db.as(f.dual);
  expect(await labels()).toEqual(["1A", "B1"]);
  expect(await count("properties")).toBe(2);
});

test("deleting a membership removes access immediately", async () => {
  await db.exec("reset role");
  await db.query("delete from memberships where user_id=$1 and property_id=$2", [f.tenantB, f.propA]);
  await db.as(f.tenantB);
  expect(await count("units")).toBe(0);
  expect(await count("tenants")).toBe(0);
});

test("a manager does not see another manager's property", async () => {
  await db.as(f.mgrA);
  expect(await count("properties")).toBe(1);
  expect(await labels()).toEqual(["1A", "1B"]);
  expect((await db.query("select * from tenants where id=$1", [f.bobId])).rows).toHaveLength(0);
});

test("only a manager can insert units and tenants; owner, cleaner and tenant are rejected", async () => {
  for (const u of [f.owner, f.cleaner, f.tenantB]) {
    await db.as(u);
    await expect(db.query("insert into units(property_id,label) values ($1,'X')", [f.propA])).rejects.toThrow();
    await expect(db.query("insert into tenants(property_id,unit_id,name) values ($1,$2,'Eve')", [f.propA, f.unit2])).rejects.toThrow();
  }
  await db.as(f.mgrA);
  await db.query("insert into units(property_id,label) values ($1,'1C')", [f.propA]);
  await db.query("insert into tenants(property_id,unit_id,name) values ($1,$2,'Ok')", [f.propA, f.unit2]);
});

test("the owner role is view-only: it cannot edit the property or change units", async () => {
  await db.as(f.owner);
  expect((await db.query("update properties set name='Mine' where id=$1 returning id", [f.propA])).rows).toHaveLength(0);
  expect((await db.query("update units set label='Z' where id=$1 returning id", [f.unit1])).rows).toHaveLength(0);
  expect((await db.query("delete from units where id=$1 returning id", [f.unit1])).rows).toHaveLength(0);
});

test("a manager can edit their property but not delete it", async () => {
  await db.as(f.mgrA);
  expect((await db.query("update properties set name='Renamed' where id=$1 returning id", [f.propA])).rows).toHaveLength(1);
  expect((await db.query("delete from properties where id=$1 returning id", [f.propA])).rows).toHaveLength(0);
  expect(await count("properties")).toBe(1);
});

test("a manager can remove a cleaner and another manager, but not the owner or themselves", async () => {
  await db.exec("reset role");
  await db.query("insert into memberships(property_id,user_id,role) values ($1,$2,'manager')", [f.propA, f.stranger]);
  await db.as(f.mgrA);
  const del = async (user: string) => (await db.query("delete from memberships where property_id=$1 and user_id=$2 returning id", [f.propA, user])).rows.length;
  expect(await del(f.owner)).toBe(0);
  expect(await del(f.mgrA)).toBe(0);
  expect(await del(f.cleaner)).toBe(1);
  expect(await del(f.stranger)).toBe(1);
});

test("a manager can read the names of people in their property, and no one else's", async () => {
  await db.as(f.mgrA);
  const names = (await db.query<{ name: string }>("select name from profiles")).rows.map((r) => r.name);
  expect(names).toEqual(expect.arrayContaining(["owner", "cleaner", "dual", "tenantB", "mgrA"]));
  expect(names).not.toContain("mgrB");
  expect(names).not.toContain("stranger");
});

test("a tenant cannot read other people's profiles", async () => {
  await db.as(f.tenantB);
  expect((await db.query<{ name: string }>("select name from profiles")).rows.map((r) => r.name)).toEqual(["tenantB"]);
});

test("only a super admin can create a property, and it adds no membership", async () => {
  await db.as(f.mgrA);
  await expect(db.query("select create_property('Mine','x')")).rejects.toThrow(/super admin/);
  await db.as(f.owner);
  await expect(db.query("select create_property('Mine','x')")).rejects.toThrow(/super admin/);
  await db.as(f.admin);
  const before = await count("memberships");
  await db.query("select create_property('Block C','3 Third St')");
  expect(await count("memberships")).toBe(before);
  expect(await count("properties")).toBe(3);
});

test("a new login gets a profile with its name", async () => {
  const x = await addUser(db, "newbie");
  await db.as(x);
  expect((await db.query<{ name: string }>("select name from profiles where id=$1", [x])).rows[0].name).toBe("newbie");
});
