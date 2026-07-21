import { Badge } from "@/components/ui/badge";
import type { WorkerSkillRow } from "@/app/dashboard/page";

const VARIANT = { VERIFIED: "verified", PENDING: "pending", REJECTED: "rejected" } as const;

export function SkillList({ skills }: { skills: WorkerSkillRow[] }) {
  if (skills.length === 0) return <p className="text-sm text-gray-500">No skills submitted yet.</p>;
  return (
    <ul className="divide-y divide-gray-100">
      {skills.map((s) => (
        <li key={s.id} className="flex items-center justify-between py-3">
          <div>
            <p className="font-medium text-gray-900">{s.skill.name}</p>
            <p className="text-sm text-gray-500">{s.skill.category}</p>
          </div>
          <Badge variant={VARIANT[s.verificationStatus]}>{s.verificationStatus}</Badge>
        </li>
      ))}
    </ul>
  );
}
