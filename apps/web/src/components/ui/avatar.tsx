const TINTS = [
  "bg-[#1c3a5e] text-white",
  "bg-[#0f7b4a] text-white",
  "bg-[#7a4419] text-white",
  "bg-[#5b2a63] text-white",
  "bg-[#1f5e5e] text-white",
  "bg-[#6b2434] text-white",
];

export function initialsFrom(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  return words.slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
}

/** Stable per-name tint so a worker keeps the same color across surfaces. */
function tintFor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return TINTS[hash % TINTS.length]!;
}

const SIZES = {
  sm: "h-9 w-9 text-xs",
  md: "h-12 w-12 text-sm",
  lg: "h-16 w-16 text-lg",
};

export function Avatar({ name, size = "md" }: { name: string; size?: keyof typeof SIZES }) {
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide ${SIZES[size]} ${tintFor(name)}`}
    >
      {initialsFrom(name)}
    </span>
  );
}
