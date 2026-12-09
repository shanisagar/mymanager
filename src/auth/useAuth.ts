import { createContext, useContext } from "react";
import type { User } from "@supabase/supabase-js";

export interface AuthValue {
  user: User | null;
  loading: boolean;
  /** True after the person opened a password-reset link and must choose a new password. */
  recovering: boolean;
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string, name: string): Promise<void>;
  signOut(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  updatePassword(password: string): Promise<void>;
}

export const AuthContext = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const v = useContext(AuthContext);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
