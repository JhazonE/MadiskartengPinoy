"use client";
import { useCallback, useEffect, useState } from "react";
import { RouteGuard } from "@/lib/route-guard";
import { useAuth } from "@/lib/auth-context";
import { apiFetch } from "@/lib/api-client";
import { ProfileForm } from "@/components/worker/profile-form";
import { SkillList } from "@/components/worker/skill-list";
import { AddSkillModal } from "@/components/worker/add-skill-modal";
import type { ProfileInput } from "@mp/shared";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";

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
  const [showAdd, setShowAdd] = useState(false);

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
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <section>
        <h1 className="text-2xl font-bold">Your profile</h1>
        <Card className="mt-4">
          <ProfileForm initial={toFormValues(profile)} token={token} onSaved={load} />
        </Card>
      </section>
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Your skills</h2>
          <Button onClick={() => setShowAdd(true)}>Add skill</Button>
        </div>
        <Card className="mt-4"><SkillList skills={profile.skills} /></Card>
      </section>
      {showAdd && <AddSkillModal token={token} onAdded={load} onClose={() => setShowAdd(false)} />}
    </div>
  );
}

export default function DashboardPage() {
  return <RouteGuard role="WORKER"><DashboardInner /></RouteGuard>;
}
