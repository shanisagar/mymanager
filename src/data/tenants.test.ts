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

import { acceptInvite, addTenant, createInvite } from "./tenants";

beforeEach(() => { for (const k of Object.keys(calls)) delete calls[k]; result.error = null; });

test("addTenant inserts a tenant with only a name", async () => {
  result.data = { id: "t1", property_id: "p1", unit_id: "u1", name: "Tina", phone: null, email: null, user_id: null };
  const t = await addTenant("p1", "u1", { name: "Tina" });
  expect(t.name).toBe("Tina");
  expect(calls["tenants.insert"]).toEqual([[[{ property_id: "p1", unit_id: "u1", name: "Tina" }]]]);
});

test("createInvite returns a URL ending in the token", async () => {
  result.data = { token: "abc123" };
  const url = await createInvite("p1", "tenant", "t1");
  expect(url.endsWith("#/invite/abc123")).toBe(true);
  expect(calls["invites.insert"]).toEqual([[[{ property_id: "p1", role: "tenant", tenant_id: "t1" }]]]);
});

test("acceptInvite returns the property id from the rpc", async () => {
  result.data = "p1";
  expect(await acceptInvite("abc123")).toBe("p1");
  expect(calls["rpc.accept_invite"]).toEqual([{ token: "abc123" }]);
});

test("acceptInvite throws the database message for a used link", async () => {
  result.error = { message: "invite already used" };
  await expect(acceptInvite("abc123")).rejects.toThrow("invite already used");
});
