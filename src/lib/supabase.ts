import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if ((!url || !key) && import.meta.env.MODE !== "test") {
  throw new Error("Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see .env.example).");
}

export const supabase = createClient(url ?? "http://localhost:54321", key ?? "test-anon-key");
