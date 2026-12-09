import { supabase } from "../lib/supabase";
import type { Property, Unit } from "./types";

function unwrap<T>(r: { data: T | null; error: unknown }): T {
  if (r.error) throw r.error instanceof Error ? r.error : new Error((r.error as { message?: string }).message ?? "Request failed");
  return r.data as T;
}

export async function listProperties(): Promise<Property[]> {
  return unwrap(await supabase.from("properties").select("id,name,address").order("name")) ?? [];
}

export async function createProperty(name: string, address: string): Promise<string> {
  return unwrap(await supabase.rpc("create_property", { name, address })) as string;
}

export async function listUnits(propertyId: string): Promise<Unit[]> {
  return unwrap(await supabase.from("units").select("id,property_id,label").eq("property_id", propertyId).order("label")) ?? [];
}

export async function createUnit(propertyId: string, label: string): Promise<Unit> {
  return unwrap(await supabase.from("units").insert([{ property_id: propertyId, label }]).select("id,property_id,label").single());
}
