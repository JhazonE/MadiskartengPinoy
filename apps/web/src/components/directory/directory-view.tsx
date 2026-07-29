"use client";
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { WorkerCard, type WorkerResult } from "./worker-card";
import { FilterBar, type Filters } from "./filter-bar";
import { EmptyState } from "@/components/ui/empty-state";

const EMPTY: Filters = { q: "", skillCategory: "", region: "", city: "", verifiedOnly: false };

function buildQuery(f: Filters): string {
  const params = new URLSearchParams();
  if (f.q) params.set("q", f.q);
  if (f.skillCategory) params.set("skillCategory", f.skillCategory);
  if (f.region) params.set("region", f.region);
  if (f.city) params.set("city", f.city);
  if (f.verifiedOnly) params.set("verifiedOnly", "true");
  const qs = params.toString();
  return qs ? `/api/directory?${qs}` : "/api/directory";
}

function CardSkeleton() {
  return (
    <div className="animate-pulse rounded-card border border-line bg-card p-5">
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 rounded-full bg-paper-dim" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-2/3 rounded bg-paper-dim" />
          <div className="h-3 w-1/2 rounded bg-paper-dim" />
        </div>
      </div>
      <div className="mt-4 h-6 w-24 rounded-full bg-paper-dim" />
    </div>
  );
}

export interface SeededFilters {
  patch: Partial<Filters>;
  nonce: number;
}

export function DirectoryView({ seeded }: { seeded?: SeededFilters | null }) {
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [results, setResults] = useState<WorkerResult[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const headingRef = useRef<HTMLDivElement>(null);

  // A hero search or category chip replaces the filters and scrolls results in.
  useEffect(() => {
    if (!seeded) return;
    setFilters({ ...EMPTY, ...seeded.patch });
    headingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [seeded]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    const t = setTimeout(() => {
      apiFetch<WorkerResult[]>(buildQuery(filters))
        .then((data) => { if (active) { setResults(data); setError(false); } })
        .catch(() => { if (active) { setError(true); setResults(null); } })
        .finally(() => { if (active) setLoading(false); });
    }, 250);
    return () => { active = false; clearTimeout(t); };
  }, [filters, reloadNonce]);

  const hasFilters = JSON.stringify(filters) !== JSON.stringify(EMPTY);

  return (
    <div className="space-y-6">
      <div ref={headingRef} className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-display text-2xl font-bold text-ink">Browse workers</h2>
        {!loading && !error && results && (
          <p className="provenance text-slate">
            {results.length} {results.length === 1 ? "worker" : "workers"}
          </p>
        )}
      </div>

      <FilterBar value={filters} onChange={setFilters} />

      {loading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)}
        </div>
      )}

      {!loading && error && (
        <div role="alert" className="rounded-card border border-danger/25 bg-danger-tint px-5 py-4">
          <p className="font-semibold text-danger">Couldn&apos;t load the directory.</p>
          <p className="mt-1 text-sm text-ink-soft">Check your connection and try again.</p>
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="mt-3 rounded-md border border-danger/30 bg-card px-3 py-1.5 text-sm font-semibold text-danger transition hover:bg-danger-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && results && results.length === 0 && (
        <EmptyState
          title="No workers match these filters."
          hint={hasFilters ? "Clear the filters to see everyone in the directory." : "Verified workers will appear here as they join."}
          action={hasFilters ? { label: "Clear filters", onClick: () => setFilters(EMPTY) } : undefined}
        />
      )}

      {!loading && !error && results && results.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((w) => <WorkerCard key={w.id} worker={w} />)}
        </div>
      )}
    </div>
  );
}
