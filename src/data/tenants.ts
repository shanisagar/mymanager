import { supabase } from "../lib/supabase";
import type { Role, Tenant } from "./types";

function unwrap<T>(r: { data: T | null; error: unknown }): T {
  if (r.error) throw new Error((r.error as { message?: string }).message ?? "Request failed");
  return r.data as T;
}

export interface NewTenant { name: string; phone?: string; email?: string }

export async function listTenants(unitId: string): Promise<Tenant[]> {
  return unwrap(await supabase.from("tenants").select("id,property_id,unit_id,name,phone,email,user_id").eq("unit_id", unitId).order("name")) ?? [];
}

export async function addTenant(propertyId: string, unitId: string, t: NewTenant): Promise<Tenant> {
  return unwrap(await supabase.from("tenants").insert([{ property_id: propertyId, unit_id: unitId, ...t }])
    .select("id,property_id,unit_id,name,phone,email,user_id").single());
}

/** Creates an invite and returns the full link to send. */
export async function createInvite(propertyId: string, role: Exclude<Role, "owner">, tenantId?: string): Promise<string> {
  const row = unwrap(await supabase.from("invites").insert([{ property_id: propertyId, role, ...(tenantId ? { tenant_id: tenantId } : {}) }])
    .select("token").single()) as { token: string };
  return `${location.origin}${location.pathname}#/invite/${row.token}`;
}

export async function acceptInvite(token: string): Promise<string> {
  return unwrap(await supabase.rpc("accept_invite", { token })) as string;
}
