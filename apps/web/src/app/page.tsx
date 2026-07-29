"use client";
import { useState } from "react";
import { Hero } from "@/components/home/hero";
import { DirectoryView, type SeededFilters } from "@/components/directory/directory-view";

export default function HomePage() {
  const [seeded, setSeeded] = useState<SeededFilters | null>(null);

  return (
    <>
      <Hero
        onSearchName={(q) => setSeeded({ patch: { q }, nonce: Date.now() })}
        onPickCategory={(skillCategory) => setSeeded({ patch: { skillCategory }, nonce: Date.now() })}
      />
      <div className="mx-auto max-w-6xl px-4 py-10">
        <DirectoryView seeded={seeded} />
      </div>
    </>
  );
}
