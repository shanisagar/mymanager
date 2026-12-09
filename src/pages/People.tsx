import { useEffect, useState } from "react";
import { Avatar } from "../components";
import { useAuth } from "../auth/useAuth";
import { listMembers, removeMember, type Member } from "../data/people";

const ROLE_LABEL: Record<Member["role"], string> = { owner: "Owner (view only)", manager: "Manager", cleaner: "Cleaner", tenant: "Tenant" };

export default function People({ propertyId, canManage }: { propertyId: string; canManage: boolean }) {
  const { user } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [error, setError] = useState("");
  const load = () => listMembers(propertyId).then(setMembers).catch((e: Error) => setError(e.message));
  useEffect(() => { void load(); }, [propertyId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function remove(m: Member) {
    if (!window.confirm(`Remove ${m.name} from this property? They will lose access straight away.`)) return;
    try { await removeMember(m.id); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not remove"); }
  }

  return (
    <div className="card">
      <h3>People</h3>
      {error && <p className="error" role="alert">{error}</p>}
      <ul className="list">
        {members.map((m) => (
          <li key={m.id}>
            <div className="row">
              <div className="item"><Avatar name={m.name} /><div><strong>{m.name}</strong><div className="muted">{ROLE_LABEL[m.role]}</div></div></div>
              {canManage && m.user_id !== user?.id && m.role !== "owner" && <button className="ghost" onClick={() => remove(m)}>Remove</button>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
