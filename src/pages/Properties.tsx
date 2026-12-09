import { useEffect, useState, type FormEvent } from "react";
import { Avatar, Empty, Skeletons } from "../components";
import { Link } from "react-router-dom";
import { createProperty, listProperties } from "../data/properties";
import type { Property } from "../data/types";

export default function Properties({ canAdd }: { canAdd: boolean }) {
  const [items, setItems] = useState<Property[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");

  const load = () => listProperties().then(setItems).catch((e: Error) => setError(e.message));
  useEffect(() => { void load(); }, []);

  async function add(e: FormEvent) {
    e.preventDefault();
    try {
      await createProperty(name, address);
      setName(""); setAddress(""); setAdding(false);
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not add"); }
  }

  if (!items) return error ? <p className="error">{error}</p> : <Skeletons />;
  return (
    <section>
      <h2>Properties</h2>
      {error && <p className="error" role="alert">{error}</p>}
      {items.length === 0 && !adding && (
        <Empty icon="🏠" title="No properties yet">
          {canAdd ? <button onClick={() => setAdding(true)}>Add your first property</button>
            : <p>Nothing here yet. Ask your administrator for an invite link.</p>}
        </Empty>
      )}
      <ul className="list">
        {items.map((p) => (<li key={p.id}><div className="item"><Avatar name={p.name} icon="🏢" /><div><Link to={`/p/${p.id}`}>{p.name}</Link><div className="muted">{p.address}</div></div></div></li>))}
      </ul>
      {canAdd && items.length > 0 && !adding && <button onClick={() => setAdding(true)}>Add property</button>}
      {adding && (
        <form onSubmit={add} className="card">
          <label htmlFor="pname">Property name</label>
          <input id="pname" value={name} onChange={(e) => setName(e.target.value)} required />
          <label htmlFor="paddr">Address</label>
          <input id="paddr" value={address} onChange={(e) => setAddress(e.target.value)} />
          <p><button type="submit">Save property</button></p>
        </form>
      )}
    </section>
  );
}
