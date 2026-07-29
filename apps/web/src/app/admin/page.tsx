"use client";
import { RouteGuard } from "@/lib/route-guard";
import { useAuth } from "@/lib/auth-context";
import { ReviewQueue } from "@/components/admin/review-queue";

function AdminInner() {
  const { session } = useAuth();
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <h1 className="text-2xl font-bold">Verification queue</h1>
      <ReviewQueue token={session!.token} />
    </div>
  );
}

export default function AdminPage() {
  return <RouteGuard role="ADMIN"><AdminInner /></RouteGuard>;
}
