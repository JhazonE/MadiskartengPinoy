export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="rounded-card border border-dashed border-line-strong p-10 text-center">
      <p className="font-display text-lg font-bold text-ink">{title}</p>
      {hint && <p className="mt-1.5 text-sm text-slate">{hint}</p>}
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-4 rounded-md border border-line-strong bg-card px-4 py-2 text-sm font-semibold text-ink transition hover:bg-paper-dim focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
