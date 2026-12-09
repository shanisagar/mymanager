import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

export default function SetNewPassword() {
  const { updatePassword } = useAuth();
  const nav = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) { setError("The two passwords don't match."); return; }
    try {
      await updatePassword(password);
      nav("/", { replace: true });
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save the password"); }
  }

  return (
    <form onSubmit={submit} className="auth card">
      <div className="logo" aria-hidden>🔑</div>
      <h2 style={{ textAlign: "center" }}>Choose a new password</h2>
      <label htmlFor="np">New password</label>
      <input id="np" type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required />
      <label htmlFor="cp">Confirm password</label>
      <input id="cp" type="password" minLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
      {error && <p className="error" role="alert">{error}</p>}
      <p><button type="submit">Save new password</button></p>
    </form>
  );
}
