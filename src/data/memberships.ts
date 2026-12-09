import { supabase } from "../lib/supabase";
import type { Role } from "./types";

export interface MyRole { propertyId: string; role: Role; unitId: string | null }

export async function myRoles(): Promise<MyRole[]> {
  const { data, error } = await supabase.from("memberships").select("property_id,role,unit_id");
  if (error) throw new Error(error.message);
  return (data ?? []).map((m) => ({ propertyId: m.property_id, role: m.role as Role, unitId: m.unit_id }));
}

export async function isSuperAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc("is_super_admin");
  if (error) throw new Error(error.message);
  return data === true;
}
