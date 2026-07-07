type Variant = "verified" | "pending" | "rejected" | "neutral";
export function Badge({ variant = "neutral", children }: { variant?: Variant; children: React.ReactNode }) {
  const styles: Record<Variant, string> = {
    verified: "bg-green-100 text-green-800",
    pending: "bg-amber-100 text-amber-800",
    rejected: "bg-red-100 text-red-800",
    neutral: "bg-gray-100 text-gray-700",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[variant]}`}>
      {variant === "verified" && <span aria-hidden>✓</span>}
      {children}
    </span>
  );
}
