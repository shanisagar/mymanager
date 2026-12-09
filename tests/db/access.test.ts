// @vitest-environment node
import { beforeEach, expect, test } from "vitest";
import { addUser, newDb, type Db } from "./helpers";

let db: Db;
let owner: string, tenantA: string, tenantB: string, stranger: string, mgr: string;
let propA: string, propB: string, unit1: string, unit2: string;

beforeEach(async () => {
  db = await newDb(1);
  owner = await addUser(db, "owner");
  tenantA = await addUser(db, "tenantA");
  tenantB = await addUser(db, "tenantB");
  stranger = await addUser(db, "stranger");
  mgr = await addUser(db, "mgr");

  await db.as(owner);
  propA = (await db.query<{ id: string }>("select create_property('Block A','1 Main St') as id")).rows[0].id;
  unit1 = (await db.query<{ id: string }>("insert into units(property_id,label) values ($1,'1A') returning id", [propA])).rows[0].id;
  unit2 = (await db.query<{ id: string }>("insert into units(property_id,label) values ($1,'1B') returning id", [propA])).rows[0].id;
  await db.query("insert into tenants(property_id,unit_id,name,user_id) values ($1,$2,'Tina',$3)", [propA, unit1, tenantA]);
  await db.query("insert into tenants(property_id,unit_id,name,user_id) values ($1,$2,'Tom',$3)", [propA, unit2, tenantB]);

  await db.as(stranger);
  propB = (await db.query<{ id: string }>("select create_property('Block B','2 Side St') as id")).rows[0].id;
  await db.query("insert into units(property_id,label) values ($1,'B1')", [propB]);

  await db.exec("reset role");
  await db.query("insert into memberships(property_id,user_id,role,unit_id) values ($1,$2,'tenant',$3)", [propA, tenantA, unit1]);
  await db.query("insert into memberships(property_id,user_id,role,unit_id) values ($1,$2,'tenant',$3)", [propA, tenantB, unit2]);
  await db.query("insert into memberships(property_id,user_id,role) values ($1,$2,'manager')", [propB, tenantA]);
});

const count = async (table: string) =>
  Number((await db.query<{ n: string }>(`select count(*) n from ${table}`)).rows[0].n);

test("owner sees own property and units", async () => {
  await db.as(owner);
  expect(await count("properties")).toBe(1);
  expect(await count("units")).toBe(2);
  expect(await count("tenants")).toBe(2);
});

test("tenant sees only their own unit and tenant row, not a neighbour's", async () => {
  await db.as(tenantB);
  const units = await db.query<{ label: string }>("select label from units");
  expect(units.rows.map((r) => r.label)).toEqual(["1B"]);
  const t = await db.query<{ name: string }>("select name from tenants");
  expect(t.rows.map((r) => r.name)).toEqual(["Tom"]);
  const guess = await db.query("select * from units where id = $1", [unit1]);
  expect(guess.rows).toHaveLength(0);
});

test("user with no memberships sees zero rows", async () => {
  const nobody = await addUser(db, "nobody");
  await db.as(nobody);
  for (const t of ["properties", "units", "tenants", "memberships", "invites"]) expect(await count(t)).toBe(0);
});

test("tenant in property A and manager in property B sees A's own unit and all of B", async () => {
  await db.as(tenantA);
  const units = await db.query<{ label: string }>("select label from units order by label");
  expect(units.rows.map((r) => r.label)).toEqual(["1A", "B1"]);
  expect(await count("properties")).toBe(2);
});

test("deleting a membership removes access immediately", async () => {
  await db.exec("reset role");
  await db.query("delete from memberships where user_id=$1 and property_id=$2", [tenantB, propA]);
  await db.as(tenantB);
  expect(await count("units")).toBe(0);
  expect(await count("tenants")).toBe(0);
});

test("only owner and manager can insert units and tenants; tenant insert is rejected", async () => {
  await db.as(tenantB);
  await expect(db.query("insert into units(property_id,label) values ($1,'X')", [propA])).rejects.toThrow();
  await expect(db.query("insert into tenants(property_id,unit_id,name) values ($1,$2,'Eve')", [propA, unit2])).rejects.toThrow();
  await db.as(owner);
  await db.query("insert into tenants(property_id,unit_id,name) values ($1,$2,'Ok')", [propA, unit2]);
});

test("a new login gets a profile with its name", async () => {
  await db.as(owner);
  const r = await db.query<{ name: string }>("select name from profiles where id=$1", [owner]);
  expect(r.rows[0].name).toBe("owner");
});
