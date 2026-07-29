import Link from "next/link";
import { WorkerDetail } from "@/components/worker/worker-detail";

export default async function WorkerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/" className="provenance text-slate transition hover:text-ink">
        ← Back to directory
      </Link>
      <div className="mt-6">
        <WorkerDetail id={id} />
      </div>
    </div>
  );
}
