import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

export default function Login() {
  const { signIn, signUp } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      if (mode === "in") await signIn(email, password);
      else await signUp(email, password, name);
      nav((loc.state as { from?: string } | null)?.from ?? "/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  return (
    <form onSubmit={submit} className="auth card">
      <div className="logo" aria-hidden>🏢</div>
      <h2 style={{ textAlign: "center" }}>{mode === "in" ? "Welcome back" : "Let's get you set up"}</h2>
      <p className="tag">{mode === "in" ? "Sign in to manage your places." : "One account for owners, managers, cleaners and tenants."}</p>
      {mode === "up" && (<><label htmlFor="name">Your name</label><input id="name" value={name} onChange={(e) => setName(e.target.value)} required /></>)}
      <label htmlFor="email">Email</label>
      <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <label htmlFor="password">Password</label>
      <input id="password" type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required />
      {error && <p className="error" role="alert">{error}</p>}
      <p><button type="submit">{mode === "in" ? "Sign in" : "Sign up"}</button></p>
      <button type="button" className="link" onClick={() => setMode(mode === "in" ? "up" : "in")}>
        {mode === "in" ? "New here? Create an account" : "Have an account? Sign in"}
      </button>
    </form>
  );
}
