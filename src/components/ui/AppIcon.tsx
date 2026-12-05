// iOS-style glass app tile: a squircle with the app's colours, a monogram, and a specular
// highlight. Monograms rather than real logos, so no brand artwork is reproduced.

const PALETTE: Record<string, [string, string]> = {
  gmail: ["#ff7a6b", "#d93025"],
  google: ["#ff7a6b", "#d93025"],
  slack: ["#a855f7", "#4a154b"],
  hubspot: ["#ffb088", "#ff5c35"],
  shopify: ["#b5e06b", "#4f8a2b"],
  x: ["#52525b", "#09090b"],
  twitter: ["#52525b", "#09090b"],
  docusign: ["#ffd84d", "#6d28d9"],
  xero: ["#5fe0ff", "#0f9fd6"],
  calendly: ["#5eb1ff", "#0060e6"],
  notion: ["#71717a", "#18181b"],
  zoom: ["#62a8ff", "#0b5cff"],
  linear: ["#8b8ff7", "#4f46e5"],
  github: ["#6b7280", "#111827"],
  salesforce: ["#6fd0ff", "#0b8bd9"],
  pipedrive: ["#5ee39a", "#0f9d58"],
};

function hash(s: string) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h);
}

export function appColors(name: string): [string, string] {
  const key = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  const first = (name.replace(/\(.*?\)/g, " ").trim().split(/\s+/)[0] ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (PALETTE[first]) return PALETTE[first];
  if (PALETTE[key]) return PALETTE[key];
  for (const [k, v] of Object.entries(PALETTE)) if (k.length >= 4 && key.startsWith(k)) return v;
  const h = hash(key) % 360;
  return [`hsl(${h} 85% 66%)`, `hsl(${(h + 28) % 360} 72% 44%)`];
}

export function monogram(name: string) {
  const clean = name.replace(/\(.*?\)/g, "").trim();
  if (/^x\b/i.test(clean) || /twitter/i.test(clean)) return "X";
  return (clean.match(/[A-Za-z0-9]/)?.[0] ?? "?").toUpperCase();
}

export default function AppIcon({
  name,
  size = 48,
  className = "",
  style,
  frost = false,
}: {
  name: string;
  size?: number;
  className?: string;
  style?: React.CSSProperties;
  /** Frosted white glass, for use on top of the app's own colour. */
  frost?: boolean;
}) {
  const [a, b] = appColors(name);
  const radius = size * 0.28;
  if (frost) {
    return (
      <span
        aria-hidden
        className={`${/\babsolute\b/.test(className) ? "" : "relative "}inline-flex shrink-0 items-center justify-center overflow-hidden font-extrabold text-white ${className}`}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          background: "linear-gradient(160deg, rgba(255,255,255,.42), rgba(255,255,255,.12))",
          backdropFilter: "blur(14px) saturate(1.6)",
          WebkitBackdropFilter: "blur(14px) saturate(1.6)",
          border: "1px solid rgba(255,255,255,.55)",
          boxShadow: `0 ${size * 0.22}px ${size * 0.5}px -${size * 0.2}px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.8), inset 0 -${size * 0.08}px ${size * 0.2}px rgba(255,255,255,.08)`,
          fontSize: size * 0.46,
          letterSpacing: "-0.04em",
          ...style,
        }}
      >
        <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2" style={{ background: "linear-gradient(180deg, rgba(255,255,255,.45), rgba(255,255,255,0))" }} />
        <span className="relative" style={{ textShadow: `0 2px 10px ${b}` }}>{monogram(name)}</span>
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={`${/\babsolute\b/.test(className) ? "" : "relative "}inline-flex shrink-0 items-center justify-center overflow-hidden font-extrabold text-white ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: `linear-gradient(145deg, ${a}, ${b})`,
        boxShadow: `0 ${size * 0.18}px ${size * 0.45}px -${size * 0.2}px ${b}, inset 0 1px 0 rgba(255,255,255,.55), inset 0 -${size * 0.06}px ${size * 0.16}px rgba(0,0,0,.18)`,
        fontSize: size * 0.46,
        letterSpacing: "-0.04em",
        ...style,
      }}
    >
      {/* glass highlight */}
      <span
        className="pointer-events-none absolute inset-x-0 top-0"
        style={{
          height: "55%",
          borderRadius: `${radius}px ${radius}px ${size}px ${size}px / ${radius}px ${radius}px ${size * 0.35}px ${size * 0.35}px`,
          background: "linear-gradient(180deg, rgba(255,255,255,.55), rgba(255,255,255,.06))",
        }}
      />
      <span className="pointer-events-none absolute inset-0" style={{ borderRadius: radius, boxShadow: "inset 0 0 0 1px rgba(255,255,255,.28)" }} />
      <span className="relative drop-shadow-[0_1px_2px_rgba(0,0,0,.25)]">{monogram(name)}</span>
    </span>
  );
}

/** The product mark: a glass key tile in the brand gradient. */
export function LogoMark({ size = 30 }: { size?: number }) {
  const r = size * 0.3;
  return (
    <span
      aria-hidden
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden"
      style={{
        width: size,
        height: size,
        borderRadius: r,
        background: "var(--grad)",
        boxShadow: "0 8px 20px -8px rgba(225,29,99,.8), inset 0 1px 0 rgba(255,255,255,.5)",
      }}
    >
      <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2" style={{ background: "linear-gradient(180deg, rgba(255,255,255,.5), rgba(255,255,255,0))" }} />
      <svg viewBox="0 0 24 24" width={size * 0.58} height={size * 0.58} fill="none" stroke="white" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" className="relative">
        <circle cx="8" cy="15" r="4" />
        <path d="M10.85 12.15 19 4" />
        <path d="m18 5 2 2" />
        <path d="m15 8 2 2" />
      </svg>
    </span>
  );
}
