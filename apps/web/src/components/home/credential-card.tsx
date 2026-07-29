import { Avatar } from "@/components/ui/avatar";

export interface FeaturedCredentialData {
  id: string;
  workerProfileId: string;
  fullName: string;
  city: string | null;
  region: string | null;
  skillName: string;
  skillCategory: string;
  credentialType: "TESDA_NC" | "CERTIFICATE" | "DIPLOMA";
  certNumber: string | null;
  verifiedAt: string;
}

const CREDENTIAL_LABEL: Record<FeaturedCredentialData["credentialType"], string> = {
  TESDA_NC: "TESDA NC",
  CERTIFICATE: "Certificate",
  DIPLOMA: "Diploma",
};

function formatVerifiedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "2-digit" });
}

/**
 * The hero's proof element: a real verified credential, shaped like the
 * laminated card a worker actually carries.
 */
export function CredentialCard({ credential }: { credential: FeaturedCredentialData }) {
  const location = [credential.city, credential.region].filter(Boolean).join(", ");
  const verifiedOn = formatVerifiedDate(credential.verifiedAt);

  return (
    <article className="relative w-full max-w-sm rounded-[18px] border border-line bg-card shadow-lift">
      {/* Seal strip — the only place this green appears in the hero. */}
      <div className="flex items-center gap-2 rounded-t-[17px] border-b border-seal-line bg-seal-tint px-5 py-2.5">
        <svg viewBox="0 0 20 20" className="h-4 w-4 text-seal" aria-hidden fill="currentColor">
          <path
            fillRule="evenodd"
            d="M10 1.5l2.1 1.36 2.5-.24 1.03 2.29 2.16 1.28-.72 2.4.72 2.4-2.16 1.28-1.03 2.29-2.5-.24L10 18.5l-2.1-1.36-2.5.24-1.03-2.29L2.21 13.8l.72-2.4-.72-2.4 2.16-1.28L5.4 5.43l2.5.24L10 1.5zm3.56 6.4a.9.9 0 00-1.32-1.22l-3.2 3.46-1.3-1.3A.9.9 0 006.47 10.1l1.97 1.97a.9.9 0 001.3-.03l3.82-4.14z"
            clipRule="evenodd"
          />
        </svg>
        <span className="provenance font-semibold text-seal">Verified</span>
      </div>

      <div className="px-5 py-5">
        <div className="flex items-center gap-3">
          <Avatar name={credential.fullName} size="lg" />
          <div className="min-w-0">
            <h3 className="truncate font-display text-lg font-bold leading-tight text-ink">
              {credential.fullName}
            </h3>
            {location && <p className="truncate text-sm text-slate">{location}</p>}
          </div>
        </div>

        <div className="mt-5 border-t border-dashed border-line pt-4">
          <p className="font-display text-base font-bold leading-snug text-ink">{credential.skillName}</p>
          <dl className="mt-3 space-y-1.5">
            <div className="flex justify-between gap-3">
              <dt className="provenance text-slate">Credential</dt>
              <dd className="provenance text-right text-ink">{CREDENTIAL_LABEL[credential.credentialType]}</dd>
            </div>
            {credential.certNumber && (
              <div className="flex justify-between gap-3">
                <dt className="provenance text-slate">Cert no.</dt>
                <dd className="provenance truncate text-right text-ink">{credential.certNumber}</dd>
              </div>
            )}
            {verifiedOn && (
              <div className="flex justify-between gap-3">
                <dt className="provenance text-slate">Checked on</dt>
                <dd className="provenance text-right text-ink">{verifiedOn}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    </article>
  );
}
