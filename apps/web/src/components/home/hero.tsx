"use client";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { CredentialCard, type FeaturedCredentialData } from "./credential-card";

const MAX_CHIPS = 6;

function CardPlaceholder() {
  return (
    <div className="w-full max-w-sm rounded-[18px] border border-dashed border-line-strong bg-card/60 p-6">
      <div className="provenance text-slate">Awaiting first verification</div>
      <p className="mt-3 text-sm text-slate">
        Verified credentials appear here as admins review them.
      </p>
    </div>
  );
}

function CardSkeleton() {
  return (
    <div className="w-full max-w-sm animate-pulse rounded-[18px] border border-line bg-card p-5">
      <div className="h-4 w-24 rounded bg-paper-dim" />
      <div className="mt-5 flex items-center gap-3">
        <div className="h-16 w-16 rounded-full bg-paper-dim" />
        <div className="space-y-2">
          <div className="h-4 w-32 rounded bg-paper-dim" />
          <div className="h-3 w-20 rounded bg-paper-dim" />
        </div>
      </div>
      <div className="mt-5 space-y-2 border-t border-dashed border-line pt-4">
        <div className="h-3 w-full rounded bg-paper-dim" />
        <div className="h-3 w-2/3 rounded bg-paper-dim" />
      </div>
    </div>
  );
}

interface SkillRow {
  id: string;
  name: string;
  category: string;
}

export function Hero({
  onSearchName,
  onPickCategory,
}: {
  onSearchName: (q: string) => void;
  onPickCategory: (category: string) => void;
}) {
  const [featured, setFeatured] = useState<FeaturedCredentialData[] | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [index, setIndex] = useState(0);
  const [term, setTerm] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch<FeaturedCredentialData[]>("/api/directory/featured")
      .then((data) => { if (active) setFeatured(data); })
      .catch(() => { if (active) setFeatured([]); })
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);

  // Chips mirror the real catalog, so clicking one always matches something.
  useEffect(() => {
    let active = true;
    apiFetch<SkillRow[]>("/api/skills")
      .then((skills) => {
        if (!active) return;
        setCategories([...new Set(skills.map((s) => s.category))].sort().slice(0, MAX_CHIPS));
      })
      .catch(() => { if (active) setCategories([]); });
    return () => { active = false; };
  }, []);

  // Rotate through the verified credentials so the hero shows breadth, not one worker.
  useEffect(() => {
    if (!featured || featured.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % featured.length), 5000);
    return () => clearInterval(id);
  }, [featured]);

  const current = featured && featured.length > 0 ? featured[index % featured.length]! : null;

  return (
    <section className="border-b border-line bg-paper">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 lg:grid-cols-[1.1fr_auto] lg:gap-16 lg:py-20">
        <div>
          <h1 className="display text-[2.25rem] text-ink sm:text-5xl lg:text-[3.75rem]">
            Every credential here{" "}
            <span className="hidden sm:inline">
              <br />
            </span>
            was checked by a person.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-slate sm:text-lg">
            Browse electricians, plumbers, masons, carpenters and tutors. See who verified
            each credential and when.
          </p>

          <form
            className="mt-8 max-w-xl"
            onSubmit={(e) => { e.preventDefault(); onSearchName(term); }}
            role="search"
          >
            <label htmlFor="hero-search" className="sr-only">Search workers by name</label>
            <div className="flex gap-2">
              <input
                id="hero-search"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="What do you need done?"
                className="w-full rounded-lg border border-line-strong bg-card px-4 py-3 text-base text-ink shadow-raise outline-none placeholder:text-slate/70 focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ink/15"
              />
              <button
                type="submit"
                className="shrink-0 rounded-lg bg-sun px-5 py-3 text-sm font-semibold text-ink transition hover:bg-sun-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                Search
              </button>
            </div>
          </form>

          {categories.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2">
              {categories.map((c) => (
                <li key={c}>
                  <button
                    type="button"
                    onClick={() => { setTerm(""); onPickCategory(c); }}
                    className="rounded-full border border-line-strong bg-card px-3.5 py-1.5 text-sm text-ink-soft transition hover:border-ink hover:bg-paper-dim focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    {c}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex justify-center lg:justify-end">
          {!loaded ? <CardSkeleton /> : current ? <CredentialCard credential={current} /> : <CardPlaceholder />}
        </div>
      </div>
    </section>
  );
}
