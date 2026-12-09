import type { ReactNode } from "react";

const HUES: [string, string][] = [["#4f46e5", "#7c3aed"], ["#0ea5e9", "#2563eb"], ["#10b981", "#0d9488"], ["#f59e0b", "#ef4444"], ["#ec4899", "#8b5cf6"]];

export function Avatar({ name, icon }: { name: string; icon?: string }) {
  const h = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % HUES.length;
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  return <span className="avatar" aria-hidden style={{ "--h1": HUES[h][0], "--h2": HUES[h][1] } as React.CSSProperties}>{icon ?? initials}</span>;
}

export function Empty({ icon, title, children }: { icon: string; title: string; children?: ReactNode }) {
  return (<div className="empty"><span className="big" aria-hidden>{icon}</span><h3>{title}</h3>{children}</div>);
}

export function Skeletons({ n = 3 }: { n?: number }) {
  return <div aria-busy="true" aria-label="Loading">{Array.from({ length: n }, (_, i) => <div className="skeleton" key={i} />)}</div>;
}
