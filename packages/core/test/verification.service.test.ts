import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@mp/db";
import { resetDb } from "./setup";
import { registerWorker } from "../src/auth.service";
import { addSkillWithCredential } from "../src/skill.service";
import { listPendingCredentials, reviewCredential } from "../src/verification.service";

beforeEach(resetDb);

async function seed() {
  const { userId } = await registerWorker({ email: "j@x.com", password: "secret123", fullName: "Juan" });
  const admin = await prisma.user.create({ data: { email: "a@x.com", passwordHash: "x", role: "ADMIN" } });
  const skill = await prisma.skill.create({ data: { name: "Plumbing NC II", category: "Plumbing" } });
  const { credentialId } = await addSkillWithCredential(userId, { skillId: skill.id, credentialType: "TESDA_NC", certNumber: "NC-9" });
  return { adminId: admin.id, credentialId };
}

describe("verification.service", () => {
  it("lists pending credentials", async () => {
    await seed();
    const pending = await listPendingCredentials();
    expect(pending).toHaveLength(1);
  });

  it("approves a credential -> VERIFIED with verifiedAt", async () => {
    const { adminId, credentialId } = await seed();
    const ws = await reviewCredential(adminId, credentialId, { decision: "VERIFIED" });
    expect(ws.verificationStatus).toBe("VERIFIED");
    expect(ws.verifiedAt).not.toBeNull();
  });

  it("rejects a credential -> REJECTED with note", async () => {
    const { adminId, credentialId } = await seed();
    const ws = await reviewCredential(adminId, credentialId, { decision: "REJECTED", reviewNote: "blurry scan" });
    expect(ws.verificationStatus).toBe("REJECTED");
  });

  it("cannot review the same credential twice", async () => {
    const { adminId, credentialId } = await seed();
    await reviewCredential(adminId, credentialId, { decision: "VERIFIED" });
    await expect(reviewCredential(adminId, credentialId, { decision: "REJECTED" })).rejects.toThrow("ALREADY_REVIEWED");
  });

  it("supports reject -> resubmit -> approve ending VERIFIED", async () => {
    const { userId } = await registerWorker({ email: "resub@x.com", password: "secret123", fullName: "Resub" });
    const admin = await prisma.user.create({ data: { email: "admin2@x.com", passwordHash: "x", role: "ADMIN" } });
    const skill = await prisma.skill.create({ data: { name: "Electrical NC II", category: "Electrical" } });

    const first = await addSkillWithCredential(userId, { skillId: skill.id, credentialType: "TESDA_NC", certNumber: "NC-1" });
    const rejected = await reviewCredential(admin.id, first.credentialId, { decision: "REJECTED", reviewNote: "blurry" });
    expect(rejected.verificationStatus).toBe("REJECTED");

    const second = await addSkillWithCredential(userId, { skillId: skill.id, credentialType: "TESDA_NC", certNumber: "NC-2" });
    expect(second.workerSkillId).toBe(first.workerSkillId);

    const pendingAfterResubmit = await prisma.workerSkill.findUnique({ where: { id: second.workerSkillId } });
    expect(pendingAfterResubmit?.verificationStatus).toBe("PENDING");

    const approved = await reviewCredential(admin.id, second.credentialId, { decision: "VERIFIED" });
    expect(approved.verificationStatus).toBe("VERIFIED");
    expect(approved.verifiedAt).not.toBeNull();
  });
});
