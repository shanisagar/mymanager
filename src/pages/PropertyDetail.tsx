import { useEffect, useState, type FormEvent } from "react";
import { Avatar, Empty } from "../components";
import { Link, useParams } from "react-router-dom";
import { isSuperAdmin, myRoles } from "../data/memberships";
import { createInvite } from "../data/tenants";
import { createUnit, listProperties, listUnits } from "../data/properties";
import type { Property, Unit } from "../data/types";

export default function PropertyDetail() {
  const { id = "" } = useParams();
  const [property, setProperty] = useState<Property | null>(null);
  const [units, setUnits] = useState<Unit[]>([]);
  const [canEdit, setCanEdit] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [staffLink, setStaffLink] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    listProperties().then((ps) => setProperty(ps.find((p) => p.id === id) ?? null)).catch((e: Error) => setError(e.message));
    listUnits(id).then(setUnits).catch((e: Error) => setError(e.message));
    Promise.all([myRoles(), isSuperAdmin()]).then(([roles, sa]) =>
      { setCanEdit(sa || roles.some((r) => r.propertyId === id && (r.role === "owner" || r.role === "manager")));
        setIsOwner(sa || roles.some((r) => r.propertyId === id && r.role === "owner")); })
      .catch(() => setCanEdit(false));
  }, [id]);

  async function add(e: FormEvent) {
    e.preventDefault();
    try {
      const u = await createUnit(id, label);
      setUnits((x) => [...x, u]);
      setLabel("");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not add"); }
  }

  async function inviteStaff(role: "manager" | "cleaner") {
    try { setStaffLink(await createInvite(id, role)); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not create invite"); }
  }

  return (
    <section>
      <p><Link to="/">← All properties</Link></p>
      <h2>{property?.name ?? "Property"}</h2>
      {error && <p className="error" role="alert">{error}</p>}
      <ul className="list">
        {units.map((u) => (<li key={u.id}><div className="item"><Avatar name={u.label} icon="🚪" />{canEdit ? <Link to={`/p/${id}/u/${u.id}`}>{u.label}</Link> : <strong>{u.label}</strong>}</div></li>))}
      </ul>
      {units.length === 0 && <Empty icon="🚪" title="No units yet">{canEdit && <p>Add the first flat or room below.</p>}</Empty>}
      {canEdit && (
        <form onSubmit={add} className="card">
          <label htmlFor="ulabel">Unit name</label>
          <input id="ulabel" value={label} onChange={(e) => setLabel(e.target.value)} required />
          <p><button type="submit">Add unit</button></p>
        </form>
      )}
      {canEdit && (
        <div className="card">
          <h3>Invite staff</h3>
          <div className="row">
            {isOwner && <button className="secondary" onClick={() => inviteStaff("manager")}>Invite manager</button>}
            <button className="secondary" onClick={() => inviteStaff("cleaner")}>Invite cleaner</button>
          </div>
          {staffLink && <p className="invite"><input readOnly value={staffLink} aria-label="Staff invite link" onFocus={(e) => e.currentTarget.select()} /></p>}
        </div>
      )}
    </section>
  );
}
