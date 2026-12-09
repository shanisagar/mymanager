import { useEffect, useState, type FormEvent } from "react";
import { Avatar, Empty } from "../components";
import { Link, useParams } from "react-router-dom";
import { isSuperAdmin, myRoles } from "../data/memberships";
import { addTenant, createInvite, listTenants } from "../data/tenants";
import type { Tenant } from "../data/types";

export default function Tenants() {
  const { id = "", unitId = "" } = useParams();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [links, setLinks] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [canEdit, setCanEdit] = useState(false);

  useEffect(() => {
    Promise.all([myRoles(), isSuperAdmin()]).then(([roles, sa]) => setCanEdit(sa || roles.some((r) => r.propertyId === id && r.role === "manager"))).catch(() => setCanEdit(false));
  }, [id]);
  useEffect(() => { listTenants(unitId).then(setTenants).catch((e: Error) => setError(e.message)); }, [unitId]);

  async function add(e: FormEvent) {
    e.preventDefault();
    try {
      const t = await addTenant(id, unitId, { name, ...(phone && { phone }), ...(email && { email }) });
      setTenants((x) => [...x, t]);
      setName(""); setPhone(""); setEmail("");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not add tenant"); }
  }

  async function invite(t: Tenant) {
    try {
      const url = await createInvite(id, "tenant", t.id);
      setLinks((l) => ({ ...l, [t.id]: url }));
      await navigator.clipboard?.writeText(url).catch(() => undefined);
      setCopied(t.id);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not create invite"); }
  }

  return (
    <section>
      <p><Link to={`/p/${id}`}>← Back to units</Link></p>
      <h2>Tenants</h2>
      {error && <p className="error" role="alert">{error}</p>}
      {tenants.length === 0 && <Empty icon="🙋" title="No tenants here yet"><p>Add the first one below — a name is enough.</p></Empty>}
      <ul className="list">
        {tenants.map((t) => (
          <li key={t.id}>
            <div className="row"><div className="item"><Avatar name={t.name} /><strong>{t.name}</strong></div>
              {t.user_id ? <span className="chip ok">Joined</span> : <span className="chip">Not joined</span>}</div>
            <div className="muted">{[t.phone, t.email].filter(Boolean).join(" · ")}</div>
            {canEdit && !t.user_id && <button className="secondary" onClick={() => invite(t)}>Create invite link</button>}
            {links[t.id] && (<p className="invite"><input readOnly value={links[t.id]} aria-label={`Invite link for ${t.name}`} onFocus={(e) => e.currentTarget.select()} />
              {copied === t.id && <span className="muted">Copied — send it to {t.name}.</span>}</p>)}
          </li>
        ))}
      </ul>
      {canEdit && <form onSubmit={add} className="card">
        <h3>Add a tenant</h3>
        <label htmlFor="tname">Name</label><input id="tname" value={name} onChange={(e) => setName(e.target.value)} required />
        <label htmlFor="tphone">Phone (optional)</label><input id="tphone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <label htmlFor="temail">Email (optional)</label><input id="temail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <p><button type="submit">Add tenant</button></p>
      </form>}
    </section>
  );
}
