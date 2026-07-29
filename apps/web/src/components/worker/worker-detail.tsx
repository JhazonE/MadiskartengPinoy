"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, ApiError } from "@/lib/api-client";
import { Avatar } from "@/components/ui/avatar";

export interface WorkerDetailSkill {
  id: string;
  name: string;
  category: string;
  credentialType: "TESDA_NC" | "CERTIFICATE" | "DIPLOMA" | null;
  certNumber: string | null;
  verifiedAt: string | null;
}

export interface WorkerDetailData {
  id: string;
  fullName: string;
  phone: string | null;
  city: string | null;
  region: string | null;
  bio: string | null;
  primarySkillCategory: string | null;
  verifiedSkills: WorkerDetailSkill[];
}

const CREDENTIAL_LABEL: Record<NonNullable<WorkerDetailSkill["credentialType"]>, string> = {
  TESDA_NC: "TESDA NC",
  CERTIFICATE: "Certificate",
  DIPLOMA: "Diploma",
};

function provenanceOf(skill: WorkerDetailSkill): string {
  const parts: string[] = [];
  if (skill.credentialType) parts.push(CREDENTIAL_LABEL[skill.credentialType]);
  if (skill.verifiedAt) {
    const d = new Date(skill.verifiedAt);
    if (!Number.isNaN(d.getTime())) {
      parts.push(`checked ${d.toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "2-digit" })}`);
    }
  }
  return parts.join(" · ");
}

function DetailSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="flex items-center gap-4">
        <div className="h-16 w-16 rounded-full bg-paper-dim" />
        <div className="space-y-2">
          <div className="h-6 w-56 rounded bg-paper-dim" />
          <div className="h-4 w-40 rounded bg-paper-dim" />
        </div>
      </div>
      <div className="h-28 rounded-card bg-paper-dim" />
      <div className="h-40 rounded-card bg-paper-dim" />
    </div>
  );
}

export function WorkerDetail({ id }: { id: string }) {
  const [worker, setWorker] = useState<WorkerDetailData | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");

  useEffect(() => {
    let active = true;
    setStatus("loading");
    apiFetch<WorkerDetailData>(`/api/directory/${encodeURIComponent(id)}`)
      .then((data) => { if (active) { setWorker(data); setStatus("ready"); } })
      .catch((e) => {
        if (!active) return;
        setStatus(e instanceof ApiError && e.status === 404 ? "missing" : "error");
      });
    return () => { active = false; };
  }, [id]);

  if (status === "loading") return <DetailSkeleton />;

  if (status === "missing") {
    return (
      <div className="rounded-card border border-dashed border-line-strong p-10 text-center">
        <p className="font-display text-lg font-bold text-ink">This worker profile isn&apos;t available.</p>
        <p className="mt-1.5 text-sm text-slate">The link may be out of date.</p>
        <Link
          href="/"
          className="mt-4 inline-block rounded-md border border-line-strong bg-card px-4 py-2 text-sm font-semibold text-ink transition hover:bg-paper-dim"
        >
          Back to the directory
        </Link>
      </div>
    );
  }

  if (status === "error" || !worker) {
    return (
      <div role="alert" className="rounded-card border border-danger/25 bg-danger-tint px-5 py-4">
        <p className="font-semibold text-danger">Couldn&apos;t load this profile.</p>
        <p className="mt-1 text-sm text-ink-soft">Check your connection and try again.</p>
      </div>
    );
  }

  const location = [worker.city, worker.region].filter(Boolean).join(", ");
  const meta = [worker.primarySkillCategory, location].filter(Boolean).join(" · ");
  const isVerified = worker.verifiedSkills.length > 0;

  return (
    <article className="space-y-8">
      <header className="flex flex-wrap items-start gap-4">
        <Avatar name={worker.fullName} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{worker.fullName}</h1>
            {isVerified && (
              <span className="inline-flex items-center gap-1 rounded-full border border-seal-line bg-seal-tint px-2.5 py-1">
                <span aria-hidden className="text-seal">✓</span>
                <span className="provenance font-semibold text-seal">Verified</span>
              </span>
            )}
          </div>
          {meta && <p className="mt-1 text-slate">{meta}</p>}
        </div>
      </header>

      {worker.bio && (
        <section>
          <h2 className="provenance mb-2 text-slate">About</h2>
          <p className="max-w-2xl leading-relaxed text-ink-soft">{worker.bio}</p>
        </section>
      )}

      <section>
        <h2 className="provenance mb-3 text-slate">Verified skills</h2>
        {isVerified ? (
          <ul className="space-y-3">
            {worker.verifiedSkills.map((s) => {
              const provenance = provenanceOf(s);
              return (
                <li key={s.id} className="rounded-card border border-line bg-card p-4 shadow-raise">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-display text-base font-bold text-ink">{s.name}</p>
                      <p className="mt-0.5 text-sm text-slate">{s.category}</p>
                    </div>
                    <span aria-hidden className="shrink-0 text-seal">✓</span>
                  </div>
                  {(provenance || s.certNumber) && (
                    <div className="mt-3 border-t border-dashed border-line pt-3">
                      {provenance && <p className="provenance text-slate">{provenance}</p>}
                      {s.certNumber && <p className="provenance mt-1 text-slate">Cert no. {s.certNumber}</p>}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-card border border-dashed border-line-strong p-6 text-sm text-slate">
            No verified credentials yet. Skills appear here once an admin checks them.
          </p>
        )}
      </section>

      <section>
        <h2 className="provenance mb-2 text-slate">Contact</h2>
        {worker.phone ? (
          <a
            href={`tel:${worker.phone}`}
            className="inline-flex items-center gap-2 rounded-md bg-sun px-4 py-2.5 font-semibold text-ink transition hover:bg-sun-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            Call {worker.phone}
          </a>
        ) : (
          <p className="text-sm text-slate">This worker hasn&apos;t added a phone number yet.</p>
        )}
      </section>
    </article>
  );
}
