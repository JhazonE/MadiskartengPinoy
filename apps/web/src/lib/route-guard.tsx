"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

export function RouteGuard({ role, children }: { role: "WORKER" | "ADMIN"; children: React.ReactNode }) {
  const { session } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (session === null) return; // still hydrating on first paint; effect re-runs when it changes
    if (session.role !== role) router.replace("/login");
  }, [session, role, router]);

  if (!session || session.role !== role) return null;
  return <>{children}</>;
}
