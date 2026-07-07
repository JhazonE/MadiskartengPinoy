import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface WorkerResult {
  id: string;
  fullName: string;
  city: string | null;
  region: string | null;
  primarySkillCategory: string | null;
  verifiedSkills: string[];
}

export function WorkerCard({ worker }: { worker: WorkerResult }) {
  const location = [worker.city, worker.region].filter(Boolean).join(", ");
  return (
    <Card>
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-semibold text-gray-900">{worker.fullName}</h3>
          {location && <p className="text-sm text-gray-500">{location}</p>}
          {worker.primarySkillCategory && <p className="mt-1 text-sm text-gray-700">{worker.primarySkillCategory}</p>}
        </div>
        {worker.verifiedSkills.length > 0 && <Badge variant="verified">Verified</Badge>}
      </div>
      {worker.verifiedSkills.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {worker.verifiedSkills.map((s) => <li key={s}><Badge variant="verified">{s}</Badge></li>)}
        </ul>
      )}
    </Card>
  );
}
