import { describe, it, expect, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@mp/db";
import { POST as register } from "@/app/api/auth/register/route";
import { PUT as putProfile } from "@/app/api/profile/route";
import { POST as postSkill } from "@/app/api/skills/route";
import { GET as adminQueue } from "@/app/api/admin/verifications/route";
import { POST as review } from "@/app/api/admin/verifications/[id]/route";
import { GET as directory } from "@/app/api/directory/route";
import { signToken } from "@mp/core";

function req(url: string, method: string, body?: unknown, token?: string) {
  return new NextRequest(`http://t${url}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

beforeEach(async () => {
  await prisma.credential.deleteMany();
  await prisma.workerSkill.deleteMany();
  await prisma.workerProfile.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.user.deleteMany();
});

describe("API e2e: register -> verify -> directory", () => {
  it("shows a worker as verified after admin approval", async () => {
    // register worker
    const regRes = await register(req("/api/auth/register", "POST", { email: "j@x.com", password: "secret123", fullName: "Juan" }));
    const { token, userId } = await regRes.json();

    // profile
    await putProfile(req("/api/profile", "PUT", { fullName: "Juan", city: "Cebu City", primarySkillCategory: "Electrical" }, token));

    // seed skill + admin
    const skill = await prisma.skill.create({ data: { name: "Electrical NC II", category: "Electrical" } });
    const admin = await prisma.user.create({ data: { email: "a@x.com", passwordHash: "x", role: "ADMIN" } });
    const adminToken = signToken({ userId: admin.id, role: "ADMIN" });

    // submit credential
    await postSkill(req("/api/skills", "POST", { skillId: skill.id, credentialType: "TESDA_NC", certNumber: "NC-1" }, token));

    // admin queue has 1
    const queue = await (await adminQueue(req("/api/admin/verifications", "GET", undefined, adminToken))).json();
    expect(queue).toHaveLength(1);

    // approve
    await review(req(`/api/admin/verifications/${queue[0].id}`, "POST", { decision: "VERIFIED" }, adminToken), {
      params: Promise.resolve({ id: queue[0].id }),
    });

    // directory shows verified worker
    const results = await (await directory(req("/api/directory?verifiedOnly=true&skillCategory=Electrical", "GET"))).json();
    expect(results).toHaveLength(1);
    expect(results[0].verifiedSkills).toContain("Electrical NC II");
    expect(userId).toBeTruthy();
  });

  it("blocks non-admin from the review queue", async () => {
    const regRes = await register(req("/api/auth/register", "POST", { email: "j@x.com", password: "secret123", fullName: "Juan" }));
    const { token } = await regRes.json();
    const res = await adminQueue(req("/api/admin/verifications", "GET", undefined, token));
    expect(res.status).toBe(403);
  });
});
