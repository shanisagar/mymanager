import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Avatar, Skeletons } from "../components";
import { adminOverview, type AdminProperty } from "../data/admin";
import { createProperty } from "../data/properties";
import { createInvite } from "../data/tenants";

export default function Admin() {
  const [items, setItems] = useState<AdminProperty[] | null>(null);
  const [denied, setDenied] = useState(false);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [links, setLinks] = useState<Record<string, string>>({});

  const load = () => adminOverview().then(setItems).catch((e: Error) => {
    if (/not allowed/i.test(e.message)) setDenied(true); else setError(e.message);
  });
  useEffect(() => { void load(); }, []);

  async function create(e: FormEvent) {
    e.preventDefault();
    try { await createProperty(name, address); setName(""); setAddress(""); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not create"); }
  }
  async function invite(p: AdminProperty, role: "manager" | "owner") {
    try { setLinks((l) => ({ ...l, [p.id]: "" })); const url = await createInvite(p.id, role); setLinks((l) => ({ ...l, [p.id]: url })); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not create invite"); }
  }

  if (denied) return <p className="error" role="alert">You don't have access to this page.</p>;
  if (!items) return error ? <p className="error" role="alert">{error}</p> : <Skeletons />;

  const managerCount = new Set(items.flatMap((p) => p.managers.map((m) => m.user_id))).size;
  const tenantCount = items.reduce((n, p) => n + p.tenants.length, 0);

  return (
    <section>
      <p><Link to="/">← Home</Link></p>
      <div className="hero"><h2>Admin overview</h2><p>Everything across every property.</p></div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="stats">
        <div className="stat"><b data-testid="stat-properties">{items.length}</b><span>Properties</span></div>
        <div className="stat"><b data-testid="stat-managers">{managerCount}</b><span>Managers</span></div>
        <div className="stat"><b data-testid="stat-tenants">{tenantCount}</b><span>Tenants</span></div>
      </div>

      <form onSubmit={create} className="card">
        <h3>New property</h3>
        <label htmlFor="apn">Property name</label><input id="apn" value={name} onChange={(e) => setName(e.target.value)} required />
        <label htmlFor="apa">Address</label><input id="apa" value={address} onChange={(e) => setAddress(e.target.value)} />
        <p><button type="submit">Create property</button></p>
      </form>

      <ul className="list">
        {items.map((p) => (
          <li key={p.id}>
            <div className="item"><Avatar name={p.name} icon="🏢" /><div><Link to={`/p/${p.id}`}>{p.name}</Link><div className="muted">{p.address}</div></div></div>
            <div className="muted">{p.units} units · {p.tenants.length} tenants</div>
            <div>{p.managers.length === 0
              ? <span className="chip">No manager yet</span>
              : p.managers.map((m) => <span className="chip ok" key={m.user_id} title={m.email ?? ""}>Manager: {m.name || m.email}</span>)}</div>
            {p.owners.length > 0 && <div>{p.owners.map((m) => <span className="chip" key={m.user_id}>Owner (view only): {m.name || m.email}</span>)}</div>}
            {p.tenants.length > 0 && <div className="muted">{p.tenants.map((t) => `${t.name} (${t.unit}${t.joined ? "" : ", not joined"})`).join(" · ")}</div>}
            <div className="row start">
              <button className="secondary" onClick={() => invite(p, "manager")}>Invite manager</button>
              <button className="secondary" onClick={() => invite(p, "owner")}>Invite owner</button>
            </div>
            {links[p.id] && <p className="invite"><input readOnly value={links[p.id]} aria-label={`Invite link for ${p.name}`} onFocus={(e) => e.currentTarget.select()} /></p>}
          </li>
        ))}
      </ul>
      {items.length === 0 && <p className="muted">No properties yet. Create the first one above.</p>}
    </section>
  );
}
