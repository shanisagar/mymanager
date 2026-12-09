import { vi } from "vitest";

const log: { table: string; method: string; args: unknown[] }[] = [];
const results: Record<string, { data: unknown; error: unknown }> = {};
function chain(table: string): unknown {
  const p: unknown = new Proxy({}, {
    get: (_t, method: string) => {
      if (method === "then") return (res: (v: unknown) => unknown) => res(results[table] ?? { data: null, error: null });
      return (...args: unknown[]) => { log.push({ table, method, args }); return p; };
    },
  });
  return p;
}
vi.mock("../lib/supabase", () => ({
  supabase: { from: (t: string) => chain(t), rpc: (fn: string) => { log.push({ table: "rpc", method: fn, args: [] }); return Promise.resolve(results["rpc"] ?? { data: null, error: null }); } },
}));

import { adminOverview } from "./admin";
import { listMembers, removeMember, updateProperty } from "./people";

beforeEach(() => { log.length = 0; for (const k of Object.keys(results)) delete results[k]; });

test("listMembers joins memberships with profile names and falls back to Unknown", async () => {
  results["memberships"] = { data: [{ id: "m1", user_id: "u1", role: "manager" }, { id: "m2", user_id: "u2", role: "tenant" }], error: null };
  results["profiles"] = { data: [{ id: "u1", name: "Maya" }], error: null };
  expect(await listMembers("p1")).toEqual([
    { id: "m1", user_id: "u1", role: "manager", name: "Maya" },
    { id: "m2", user_id: "u2", role: "tenant", name: "Unknown" },
  ]);
});

test("listMembers returns an empty list without asking for profiles when there are no members", async () => {
  results["memberships"] = { data: [], error: null };
  expect(await listMembers("p1")).toEqual([]);
  expect(log.some((c) => c.table === "profiles")).toBe(false);
});

test("removeMember deletes the membership by id", async () => {
  await removeMember("m1");
  expect(log).toContainEqual({ table: "memberships", method: "delete", args: [] });
  expect(log).toContainEqual({ table: "memberships", method: "eq", args: ["id", "m1"] });
});

test("removeMember throws the database message when refused", async () => {
  results["memberships"] = { data: null, error: { message: "denied" } };
  await expect(removeMember("m1")).rejects.toThrow("denied");
});

test("updateProperty sends the new name and address", async () => {
  await updateProperty("p1", "New name", "New street");
  expect(log).toContainEqual({ table: "properties", method: "update", args: [{ name: "New name", address: "New street" }] });
});

test("adminOverview returns the rpc result and throws its error", async () => {
  results["rpc"] = { data: [{ id: "p1", name: "A" }], error: null };
  expect(await adminOverview()).toEqual([{ id: "p1", name: "A" }]);
  results["rpc"] = { data: null, error: { message: "not allowed" } };
  await expect(adminOverview()).rejects.toThrow("not allowed");
});
