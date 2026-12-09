/** Caretaka mark: a "C" that wraps around a small home, for care. */
export default function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Caretaka logo" style={{ background: "none", boxShadow: "none" }}>
      <defs>
        <linearGradient id="caretaka-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4f46e5" /><stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#caretaka-g)" />
      <path d="M45 19A18 18 0 1 0 45 45" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      <path d="M32 24.5 41 31.5V41H23V31.5Z" fill="#fff" strokeLinejoin="round" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}
