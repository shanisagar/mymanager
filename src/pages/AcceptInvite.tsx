import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { acceptInvite } from "../data/tenants";

const FRIENDLY: [RegExp, string][] = [
  [/already used/i, "This invite link has already been used. Ask for a new one."],
  [/expired/i, "This invite link has expired. Ask for a new one."],
  [/already a member/i, "You already have access to this property."],
  [/invalid/i, "This invite link isn't valid. Check you copied all of it."],
];

export default function AcceptInvite() {
  const { token = "" } = useParams();
  const nav = useNavigate();
  const started = useRef(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    acceptInvite(token)
      .then(() => nav("/", { replace: true }))
      .catch((e: Error) => setError(FRIENDLY.find(([re]) => re.test(e.message))?.[1] ?? e.message));
  }, [token, nav]);

  if (error) return (<div className="card center"><p className="error" role="alert">{error}</p><Link to="/">Go to my home</Link></div>);
  return <div className="card center"><div className="spinner" aria-hidden /><p>Joining…</p></div>;
}
