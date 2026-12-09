import { supabase } from "../lib/supabase";
import type { Role } from "./types";

export interface Member { id: string; user_id: string; role: Role; name: string }

export async function listMembers(propertyId: string): Promise<Member[]> {
  const m = await supabase.from("memberships").select("id,user_id,role").eq("property_id", propertyId);
  if (m.error) throw new Error(m.error.message);
  const rows = (m.data ?? []) as { id: string; user_id: string; role: Role }[];
  if (rows.length === 0) return [];
  const p = await supabase.from("profiles").select("id,name").in("id", rows.map((r) => r.user_id));
  if (p.error) throw new Error(p.error.message);
  const names = new Map(((p.data ?? []) as { id: string; name: string }[]).map((x) => [x.id, x.name]));
  return rows.map((r) => ({ ...r, name: names.get(r.user_id) || "Unknown" }));
}

export async function removeMember(membershipId: string): Promise<void> {
  const { error } = await supabase.from("memberships").delete().eq("id", membershipId);
  if (error) throw new Error(error.message);
}

export async function updateProperty(id: string, name: string, address: string): Promise<void> {
  const { error } = await supabase.from("properties").update({ name, address }).eq("id", id);
  if (error) throw new Error(error.message);
}
