"use client";
import { useCallback, useEffect, useState } from "react";
import { RouteGuard } from "@/lib/route-guard";
import { useAuth } from "@/lib/auth-context";
import { apiFetch } from "@/lib/api-client";
import { ProfileForm } from "@/components/worker/profile-form";
import type { ProfileInput } from "@mp/shared";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

export interface WorkerSkillRow { id: string; verificationStatus: "PENDING" | "VERIFIED" | "REJECTED"; skill: { id: string; name: string; category: string } }
export interface WorkerProfileData extends ProfileInput { id: string; skills: WorkerSkillRow[] }

function toFormValues(p: WorkerProfileData): ProfileInput {
  return { fullName: p.fullName, phone: p.phone ?? "", region: p.region ?? "", city: p.city ?? "", bio: p.bio ?? "", primarySkillCategory: p.primarySkillCategory ?? "" };
}

function DashboardInner() {
  const { session } = useAuth();
  const token = session!.token;
  const [profile, setProfile] = useState<WorkerProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    apiFetch<WorkerProfileData | null>("/api/profile", { token })
      .then((p) => setProfile(p))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <Spinner />;
  if (!profile) return <p>Could not load your profile.</p>;

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-2xl font-bold">Your profile</h1>
        <Card className="mt-4">
          <ProfileForm initial={toFormValues(profile)} token={token} onSaved={load} />
        </Card>
      </section>
      {/* Skills section added in Task 9 */}
    </div>
  );
}

export default function DashboardPage() {
  return <RouteGuard role="WORKER"><DashboardInner /></RouteGuard>;
}
