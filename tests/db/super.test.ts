// @vitest-environment node
import { beforeEach, expect, test } from "vitest";
import { addUser, newDb, type Db } from "./helpers";

let db: Db;
let admin: string, ownerA: string, ownerB: string, propA: string, propB: string;
const count = async (t: string) => Number((await db.query<{ n: string }>(`select count(*) n from ${t}`)).rows[0].n);

beforeEach(async () => {
  db = await newDb(2);
  admin = await addUser(db, "admin");
  ownerA = await addUser(db, "ownerA");
  ownerB = await addUser(db, "ownerB");
  await db.as(ownerA);
  propA = (await db.query<{ id: string }>("select create_property('A','a') id")).rows[0].id;
  await db.query("insert into units(property_id,label) values ($1,'A1')", [propA]);
  await db.as(ownerB);
  propB = (await db.query<{ id: string }>("select create_property('B','b') id")).rows[0].id;
  await db.query("insert into units(property_id,label) values ($1,'B1')", [propB]);
  await db.exec("reset role");
  await db.query("insert into super_admins(user_id) values ($1)", [admin]);
});

test("super admin sees every property, unit, membership and profile", async () => {
  await db.as(admin);
  expect(await count("properties")).toBe(2);
  expect(await count("units")).toBe(2);
  expect(await count("memberships")).toBe(2);
  expect(await count("profiles")).toBe(3);
});

test("super admin can edit any property and add units", async () => {
  await db.as(admin);
  await db.query("update properties set name='Renamed' where id=$1", [propB]);
  await db.query("insert into units(property_id,label) values ($1,'B2')", [propB]);
  await db.as(ownerB);
  expect((await db.query<{ name: string }>("select name from properties")).rows[0].name).toBe("Renamed");
});

test("ordinary owner still cannot see the other owner's property", async () => {
  await db.as(ownerA);
  expect(await count("properties")).toBe(1);
  expect(await count("profiles")).toBe(1);
});

test("nobody can make themselves super admin", async () => {
  await db.as(ownerA);
  await expect(db.query("insert into super_admins(user_id) values ($1)", [ownerA])).rejects.toThrow();
  expect((await db.query<{ s: boolean }>("select is_super_admin() s")).rows[0].s).toBe(false);
  await db.as(admin);
  expect((await db.query<{ s: boolean }>("select is_super_admin() s")).rows[0].s).toBe(true);
});
