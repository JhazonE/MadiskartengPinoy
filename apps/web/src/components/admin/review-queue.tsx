"use client";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { EmptyState } from "@/components/ui/empty-state";

interface PendingCredential { id: string; type: "TESDA_NC" | "CERTIFICATE" | "DIPLOMA"; fileUrl: string | null; certNumber: string | null; submittedAt: string }

export function ReviewQueue({ token }: { token: string }) {
  const [items, setItems] = useState<PendingCredential[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    apiFetch<PendingCredential[]>("/api/admin/verifications", { token }).then(setItems).catch(() => setItems([]));
  }, [token]);
  useEffect(() => { load(); }, [load]);

  async function review(id: string, decision: "VERIFIED" | "REJECTED") {
    setBusy(id);
    const body: { decision: "VERIFIED" | "REJECTED"; reviewNote?: string } = { decision };
    if (decision === "REJECTED") {
      const note = window.prompt("Reason for rejection (optional):") ?? undefined;
      if (note) body.reviewNote = note;
    }
    try {
      await apiFetch(`/api/admin/verifications/${id}`, { method: "POST", token, body });
      load();
    } finally {
      setBusy(null);
    }
  }

  if (items === null) return <Spinner />;
  if (items.length === 0) return <EmptyState title="No pending verifications" hint="You're all caught up." />;

  return (
    <ul className="space-y-3">
      {items.map((c) => (
        <li key={c.id}>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <Badge variant="pending">{c.type}</Badge>
                <p className="mt-2 text-sm text-gray-700">{c.certNumber ?? c.fileUrl ?? "—"}</p>
                <p className="text-xs text-gray-400">Submitted {new Date(c.submittedAt).toLocaleDateString()}</p>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => review(c.id, "VERIFIED")} disabled={busy === c.id}>Approve</Button>
                <Button variant="danger" onClick={() => review(c.id, "REJECTED")} disabled={busy === c.id}>Reject</Button>
              </div>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
