import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Logo from "../Logo";
import { useAuth } from "../auth/useAuth";

export default function Login() {
  const { signIn, signUp, requestPasswordReset } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [mode, setMode] = useState<"in" | "up" | "reset">("in");
  const [sent, setSent] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      if (mode === "reset") { await requestPasswordReset(email); setSent(true); return; }
      if (mode === "in") await signIn(email, password);
      else await signUp(email, password, name);
      nav((loc.state as { from?: string } | null)?.from ?? "/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  const title = mode === "in" ? "Welcome back" : mode === "up" ? "Let's get you set up" : "Reset your password";
  const tag = mode === "in" ? "Sign in to manage your places." : mode === "up" ? "One account for owners, managers, cleaners and tenants." : "We'll email you a link to choose a new password.";
  return (
    <form onSubmit={submit} className="auth card">
      <Logo size={56} />
      <h2 style={{ textAlign: "center" }}>{title}</h2>
      <p className="tag">{tag}</p>
      {mode === "up" && (<><label htmlFor="name">Your name</label><input id="name" value={name} onChange={(e) => setName(e.target.value)} required /></>)}
      <label htmlFor="email">Email</label>
      <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      {mode !== "reset" && (<><label htmlFor="password">Password</label>
        <input id="password" type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required /></>)}
      {error && <p className="error" role="alert">{error}</p>}
      {sent && <p className="chip ok" role="status">Check your email for the reset link.</p>}
      <p><button type="submit">{mode === "in" ? "Sign in" : mode === "up" ? "Sign up" : "Send reset link"}</button></p>
      {mode === "in" && <p><button type="button" className="link" onClick={() => { setMode("reset"); setError(""); setSent(false); }}>Forgot password?</button></p>}
      <button type="button" className="link" onClick={() => { setMode(mode === "in" ? "up" : "in"); setError(""); setSent(false); }}>
        {mode === "in" ? "New here? Create an account" : mode === "up" ? "Have an account? Sign in" : "Back to sign in"}
      </button>
    </form>
  );
}
