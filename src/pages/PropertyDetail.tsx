import { useEffect, useState, type FormEvent } from "react";
import { Avatar, Empty } from "../components";
import { Link, useParams } from "react-router-dom";
import { isSuperAdmin, myRoles } from "../data/memberships";
import { createInvite } from "../data/tenants";
import { createUnit, listProperties, listUnits } from "../data/properties";
import { updateProperty } from "../data/people";
import People from "./People";
import type { Property, Unit } from "../data/types";

export default function PropertyDetail() {
  const { id = "" } = useParams();
  const [property, setProperty] = useState<Property | null>(null);
  const [units, setUnits] = useState<Unit[]>([]);
  const [canEdit, setCanEdit] = useState(false);
  const [canView, setCanView] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pname, setPname] = useState("");
  const [paddr, setPaddr] = useState("");
  const [staffLink, setStaffLink] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    listProperties().then((ps) => setProperty(ps.find((p) => p.id === id) ?? null)).catch((e: Error) => setError(e.message));
    listUnits(id).then(setUnits).catch((e: Error) => setError(e.message));
    Promise.all([myRoles(), isSuperAdmin()]).then(([roles, sa]) =>
      { setCanEdit(sa || roles.some((r) => r.propertyId === id && r.role === "manager"));
        setCanView(sa || roles.some((r) => r.propertyId === id && (r.role === "manager" || r.role === "owner"))); })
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

  async function saveEdit(e: FormEvent) {
    e.preventDefault();
    try { await updateProperty(id, pname, paddr); setProperty((p) => (p ? { ...p, name: pname, address: paddr } : p)); setEditing(false); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not save"); }
  }

  async function inviteStaff(role: "manager" | "cleaner") {
    try { setStaffLink(await createInvite(id, role)); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not create invite"); }
  }

  return (
    <section>
      <p><Link to="/">← All properties</Link></p>
      <h2>{property?.name ?? "Property"}</h2>
      {property?.address && <p className="muted">{property.address}</p>}
      {canEdit && !editing && <button className="ghost" onClick={() => { setPname(property?.name ?? ""); setPaddr(property?.address ?? ""); setEditing(true); }}>Edit property</button>}
      {editing && (
        <form onSubmit={saveEdit} className="card">
          <label htmlFor="epn">Property name</label><input id="epn" value={pname} onChange={(e) => setPname(e.target.value)} required />
          <label htmlFor="epa">Address</label><input id="epa" value={paddr} onChange={(e) => setPaddr(e.target.value)} />
          <div className="row start"><button type="submit">Save</button><button type="button" className="ghost" onClick={() => setEditing(false)}>Cancel</button></div>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <ul className="list">
        {units.map((u) => (<li key={u.id}><div className="item"><Avatar name={u.label} icon="🚪" />{canView ? <Link to={`/p/${id}/u/${u.id}`}>{u.label}</Link> : <strong>{u.label}</strong>}</div></li>))}
      </ul>
      {units.length === 0 && <Empty icon="🚪" title="No units yet">{canEdit && <p>Add the first flat or room below.</p>}</Empty>}
      {canEdit && (
        <form onSubmit={add} className="card">
          <label htmlFor="ulabel">Unit name</label>
          <input id="ulabel" value={label} onChange={(e) => setLabel(e.target.value)} required />
          <p><button type="submit">Add unit</button></p>
        </form>
      )}
      {(canEdit || canView) && <People propertyId={id} canManage={canEdit} />}
      {canEdit && (
        <div className="card">
          <h3>Invite staff</h3>
          <div className="row">
            <button className="secondary" onClick={() => inviteStaff("manager")}>Invite manager</button>
            <button className="secondary" onClick={() => inviteStaff("cleaner")}>Invite cleaner</button>
          </div>
          {staffLink && <p className="invite"><input readOnly value={staffLink} aria-label="Staff invite link" onFocus={(e) => e.currentTarget.select()} /></p>}
        </div>
      )}
    </section>
  );
}
