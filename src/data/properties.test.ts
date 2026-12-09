import { vi } from "vitest";

const calls: Record<string, unknown[]> = {};
const result = { data: null as unknown, error: null as unknown };
function chain(table: string) {
  const c: Record<string, unknown> = {};
  for (const m of ["select", "insert", "order", "eq", "single"]) {
    c[m] = (...a: unknown[]) => { (calls[`${table}.${m}`] ??= []).push(a); return c; };
  }
  c.then = (res: (v: unknown) => unknown) => res(result);
  return c;
}
vi.mock("../lib/supabase", () => ({
  supabase: {
    from: (t: string) => chain(t),
    rpc: (fn: string, args: unknown) => { (calls[`rpc.${fn}`] ??= []).push(args); return Promise.resolve(result); },
  },
}));

import { createProperty, createUnit, listProperties } from "./properties";

beforeEach(() => { for (const k of Object.keys(calls)) delete calls[k]; result.error = null; });

test("lists properties", async () => {
  result.data = [{ id: "1", name: "A", address: "x" }];
  expect(await listProperties()).toEqual([{ id: "1", name: "A", address: "x" }]);
});

test("createProperty calls the create_property rpc with name and address", async () => {
  result.data = "new-id";
  expect(await createProperty("Block A", "1 Main St")).toBe("new-id");
  expect(calls["rpc.create_property"]).toEqual([{ name: "Block A", address: "1 Main St" }]);
});

test("createUnit inserts a unit for the property and returns it", async () => {
  result.data = { id: "u1", property_id: "p1", label: "1A" };
  expect(await createUnit("p1", "1A")).toEqual({ id: "u1", property_id: "p1", label: "1A" });
  expect(calls["units.insert"]).toEqual([[[{ property_id: "p1", label: "1A" }]]]);
});

test("a database error is thrown", async () => {
  result.error = new Error("denied");
  await expect(listProperties()).rejects.toThrow("denied");
});
