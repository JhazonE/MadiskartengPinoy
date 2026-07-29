"use client";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";

export interface Filters {
  q: string;
  skillCategory: string;
  region: string;
  city: string;
  verifiedOnly: boolean;
}

interface SkillRow {
  id: string;
  name: string;
  category: string;
}

const fieldClass =
  "w-full rounded-md border border-line-strong bg-card px-3 py-2 text-sm text-ink outline-none placeholder:text-slate/60 focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ink/15";

const labelClass = "provenance mb-1.5 block text-slate";

export function FilterBar({ value, onChange }: { value: Filters; onChange: (f: Filters) => void }) {
  const [categories, setCategories] = useState<string[]>([]);
  const set = (patch: Partial<Filters>) => onChange({ ...value, ...patch });

  // Categories come from the skills catalog, so a filter can never be a typo.
  useEffect(() => {
    let active = true;
    apiFetch<SkillRow[]>("/api/skills")
      .then((skills) => {
        if (!active) return;
        setCategories([...new Set(skills.map((s) => s.category))].sort());
      })
      .catch(() => { if (active) setCategories([]); });
    return () => { active = false; };
  }, []);

  return (
    <div className="rounded-card border border-line bg-card p-4 shadow-raise">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className={labelClass} htmlFor="filter-name">Name</label>
          <input
            id="filter-name"
            className={fieldClass}
            placeholder="Search by name"
            value={value.q}
            onChange={(e) => set({ q: e.target.value })}
          />
        </div>

        <div>
          <label className={labelClass} htmlFor="filter-category">Skill category</label>
          <select
            id="filter-category"
            className={fieldClass}
            value={value.skillCategory}
            onChange={(e) => set({ skillCategory: e.target.value })}
          >
            <option value="">All categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div>
          <label className={labelClass} htmlFor="filter-region">Region</label>
          <input
            id="filter-region"
            className={fieldClass}
            placeholder="Any region"
            value={value.region}
            onChange={(e) => set({ region: e.target.value })}
          />
        </div>

        <div>
          <label className={labelClass} htmlFor="filter-city">City</label>
          <input
            id="filter-city"
            className={fieldClass}
            placeholder="Any city"
            value={value.city}
            onChange={(e) => set({ city: e.target.value })}
          />
        </div>
      </div>

      <div className="mt-4 border-t border-line pt-3">
        <button
          type="button"
          role="switch"
          aria-checked={value.verifiedOnly}
          onClick={() => set({ verifiedOnly: !value.verifiedOnly })}
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
            value.verifiedOnly
              ? "border-seal-line bg-seal-tint text-seal"
              : "border-line-strong bg-card text-slate hover:border-ink hover:text-ink"
          }`}
        >
          <span aria-hidden className={value.verifiedOnly ? "text-seal" : "text-slate/60"}>✓</span>
          Verified only
        </button>
      </div>
    </div>
  );
}
