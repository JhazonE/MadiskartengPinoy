"use client";
import { Input } from "@/components/ui/input";

export interface Filters {
  q: string;
  skillCategory: string;
  region: string;
  city: string;
  verifiedOnly: boolean;
}

export function FilterBar({ value, onChange }: { value: Filters; onChange: (f: Filters) => void }) {
  const set = (patch: Partial<Filters>) => onChange({ ...value, ...patch });
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Input placeholder="Search name" value={value.q} onChange={(e) => set({ q: e.target.value })} aria-label="Search name" />
      <Input placeholder="Skill category" value={value.skillCategory} onChange={(e) => set({ skillCategory: e.target.value })} aria-label="Skill category" />
      <Input placeholder="Region" value={value.region} onChange={(e) => set({ region: e.target.value })} aria-label="Region" />
      <Input placeholder="City" value={value.city} onChange={(e) => set({ city: e.target.value })} aria-label="City" />
      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" checked={value.verifiedOnly} onChange={(e) => set({ verifiedOnly: e.target.checked })} aria-label="Verified only" />
        Verified only
      </label>
    </div>
  );
}
