import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { isSuperAdmin, myRoles, type MyRole } from "../data/memberships";
import { listProperties, listUnits } from "../data/properties";
import type { Property, Unit } from "../data/types";
import { Avatar, Skeletons } from "../components";
import Properties from "./Properties";

function TenantHome({ roles }: { roles: MyRole[] }) {
  const [rows, setRows] = useState<{ property: Property; units: Unit[] }[] | null>(null);
  useEffect(() => {
    (async () => {
      const props = await listProperties();
      const mine = props.filter((p) => roles.some((r) => r.propertyId === p.id));
      setRows(await Promise.all(mine.map(async (property) => ({ property, units: await listUnits(property.id) }))));
    })().catch(() => setRows([]));
  }, [roles]);
  if (!rows) return <Skeletons n={1} />;
  return (
    <section>
      <div className="hero"><h2>Welcome home 👋</h2><p>Here is your place.</p></div>
      <ul className="list">
        {rows.flatMap(({ property, units }) => units.map((u) => (
          <li key={u.id}><div className="item"><Avatar name={u.label} icon="🏠" /><div><strong>{property.name}</strong><div>Unit {u.label}</div></div></div><div className="muted">{property.address}</div></li>
        )))}
      </ul>
    </section>
  );
}

export default function Home() {
  const [state, setState] = useState<{ roles: MyRole[]; sa: boolean } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([myRoles(), isSuperAdmin()]).then(([roles, sa]) => setState({ roles, sa })).catch((e: Error) => setError(e.message));
  }, []);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!state) return <Skeletons />;
  const { roles, sa } = state;

  if (!sa && roles.length > 0 && roles.every((r) => r.role === "tenant")) return <TenantHome roles={roles} />;
  const canAdd = sa;
  return (
    <>
      {sa && <div className="row"><span className="chip ok">Super admin — you can see everything</span><Link to="/admin">Admin overview →</Link></div>}
      {!sa && roles.length === 0 && <p className="muted">Ask your administrator for an invite link to join a property.</p>}
      <Properties canAdd={canAdd} />
    </>
  );
}
