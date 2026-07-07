"use client";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { WorkerCard, type WorkerResult } from "./worker-card";
import { FilterBar, type Filters } from "./filter-bar";
import { Spinner } from "@/components/ui/spinner";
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

export function DirectoryView() {
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [results, setResults] = useState<WorkerResult[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const t = setTimeout(() => {
      apiFetch<WorkerResult[]>(buildQuery(filters))
        .then((data) => { if (active) setResults(data); })
        .catch(() => { if (active) setResults([]); })
        .finally(() => { if (active) setLoading(false); });
    }, 250);
    return () => { active = false; clearTimeout(t); };
  }, [filters]);

  return (
    <div className="space-y-6">
      <FilterBar value={filters} onChange={setFilters} />
      {loading && <Spinner label="Searching…" />}
      {!loading && results && results.length === 0 && <EmptyState title="No workers found" hint="Try adjusting your filters." />}
      {!loading && results && results.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((w) => <WorkerCard key={w.id} worker={w} />)}
        </div>
      )}
    </div>
  );
}
