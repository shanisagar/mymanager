/** Unitly mark: a "U" shaped like a doorway, with a dot for the unit inside. */
export default function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Unitly logo" style={{ background: "none", boxShadow: "none" }}>
      <defs>
        <linearGradient id="unitly-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4f46e5" /><stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#unitly-g)" />
      <path d="M20 17v20a12 12 0 0 0 24 0V17" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="32" cy="27" r="3.6" fill="#fff" />
    </svg>
  );
}
