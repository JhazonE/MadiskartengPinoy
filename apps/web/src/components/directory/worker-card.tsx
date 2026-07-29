import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";

export interface WorkerResult {
  id: string;
  fullName: string;
  city: string | null;
  region: string | null;
  primarySkillCategory: string | null;
  verifiedSkills: string[];
}

const MAX_VISIBLE_SKILLS = 3;

export function WorkerCard({ worker }: { worker: WorkerResult }) {
  const location = [worker.city, worker.region].filter(Boolean).join(", ");
  const meta = [worker.primarySkillCategory, location].filter(Boolean).join(" · ");
  const isVerified = worker.verifiedSkills.length > 0;
  const visible = worker.verifiedSkills.slice(0, MAX_VISIBLE_SKILLS);
  const overflow = worker.verifiedSkills.length - visible.length;

  return (
    <article className="relative flex h-full flex-col rounded-card border border-line bg-card p-5 shadow-raise transition hover:border-line-strong hover:shadow-lift focus-within:border-ink">
      <div className="flex items-start gap-3">
        <Avatar name={worker.fullName} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-base font-bold leading-snug text-ink">
              {/* Stretched link: the whole card is the target, but only the
                  name is the accessible link text. */}
              <Link
                href={`/worker/${worker.id}`}
                className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none"
              >
                {worker.fullName}
              </Link>
            </h3>
            {isVerified && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-seal-line bg-seal-tint px-2 py-0.5">
                <span aria-hidden className="text-seal">✓</span>
                <span className="provenance font-semibold text-seal">Verified</span>
              </span>
            )}
          </div>
          {meta && <p className="mt-1 text-sm leading-snug text-slate">{meta}</p>}
        </div>
      </div>

      {isVerified ? (
        <ul className="mt-4 flex flex-wrap gap-1.5 pt-0.5">
          {visible.map((s) => (
            <li
              key={s}
              className="rounded-full border border-line bg-paper px-2.5 py-1 text-xs font-medium text-ink-soft"
            >
              {s}
            </li>
          ))}
          {overflow > 0 && (
            <li className="rounded-full border border-dashed border-line-strong px-2.5 py-1 text-xs text-slate">
              +{overflow} more
            </li>
          )}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-slate">No verified credentials yet.</p>
      )}
    </article>
  );
}
