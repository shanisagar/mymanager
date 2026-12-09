import { supabase } from "../lib/supabase";

export interface Person { user_id: string; name: string; email: string | null }
export interface AdminProperty {
  id: string; name: string; address: string; units: number;
  tenants: { id: string; name: string; unit: string; joined: boolean }[];
  managers: Person[]; owners: Person[];
}

export async function adminOverview(): Promise<AdminProperty[]> {
  const { data, error } = await supabase.rpc("admin_overview");
  if (error) throw new Error(error.message);
  return (data ?? []) as AdminProperty[];
}
