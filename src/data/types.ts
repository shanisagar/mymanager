export type Role = "owner" | "manager" | "cleaner" | "tenant";
export interface Property { id: string; name: string; address: string }
export interface Unit { id: string; property_id: string; label: string }
export interface Tenant { id: string; property_id: string; unit_id: string; name: string; phone: string | null; email: string | null; user_id: string | null }
