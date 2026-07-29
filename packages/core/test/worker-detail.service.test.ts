import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@mp/db";
import { resetDb } from "./setup";
import { registerWorker } from "../src/auth.service";
import { addSkillWithCredential } from "../src/skill.service";
import { reviewCredential } from "../src/verification.service";
import { updateProfile } from "../src/profile.service";
import { getWorkerById } from "../src/directory.service";

beforeEach(resetDb);

async function admin() {
  return prisma.user.upsert({
    where: { email: "admin@x.com" },
    create: { email: "admin@x.com", passwordHash: "x", role: "ADMIN" },
    update: {},
  });
}

describe("getWorkerById", () => {
  it("returns the public profile with verified skills and provenance", async () => {
    const a = await admin();
    const { userId } = await registerWorker({ email: "j@x.com", password: "secret123", fullName: "Juan Dela Cruz" });
    await updateProfile(userId, {
      fullName: "Juan Dela Cruz",
      phone: "09171234567",
      city: "Cebu City",
      region: "Central Visayas",
      bio: "Fifteen years wiring homes.",
      primarySkillCategory: "Electrical",
    });
    const skill = await prisma.skill.create({ data: { name: "Electrical Installation NC II", category: "Electrical" } });
    const { credentialId } = await addSkillWithCredential(userId, {
      skillId: skill.id, credentialType: "TESDA_NC", certNumber: "NC-1",
    });
    await reviewCredential(a.id, credentialId, { decision: "VERIFIED" });

    const profile = await prisma.workerProfile.findUniqueOrThrow({ where: { userId } });
    const worker = await getWorkerById(profile.id);

    expect(worker).toMatchObject({
      id: profile.id,
      fullName: "Juan Dela Cruz",
      phone: "09171234567",
      city: "Cebu City",
      region: "Central Visayas",
      bio: "Fifteen years wiring homes.",
      primarySkillCategory: "Electrical",
    });
    expect(worker!.verifiedSkills).toHaveLength(1);
    expect(worker!.verifiedSkills[0]).toMatchObject({
      name: "Electrical Installation NC II",
      category: "Electrical",
      credentialType: "TESDA_NC",
    });
    expect(worker!.verifiedSkills[0]!.verifiedAt).toBeInstanceOf(Date);
  });

  it("never exposes pending or rejected skills", async () => {
    const a = await admin();
    const { userId } = await registerWorker({ email: "p@x.com", password: "secret123", fullName: "Pedro" });
    await updateProfile(userId, { fullName: "Pedro", primarySkillCategory: "Plumbing" });

    const verified = await prisma.skill.create({ data: { name: "Plumbing NC II", category: "Plumbing" } });
    const pending = await prisma.skill.create({ data: { name: "Pipefitting NC II", category: "Plumbing" } });
    const rejected = await prisma.skill.create({ data: { name: "Welding NC II", category: "Welding" } });

    const ok = await addSkillWithCredential(userId, { skillId: verified.id, credentialType: "TESDA_NC", certNumber: "NC-A" });
    await reviewCredential(a.id, ok.credentialId, { decision: "VERIFIED" });

    await addSkillWithCredential(userId, { skillId: pending.id, credentialType: "TESDA_NC", certNumber: "NC-B" });

    const bad = await addSkillWithCredential(userId, { skillId: rejected.id, credentialType: "TESDA_NC", certNumber: "NC-C" });
    await reviewCredential(a.id, bad.credentialId, { decision: "REJECTED", reviewNote: "blurry scan" });

    const profile = await prisma.workerProfile.findUniqueOrThrow({ where: { userId } });
    const worker = await getWorkerById(profile.id);

    const names = worker!.verifiedSkills.map((s) => s.name);
    expect(names).toEqual(["Plumbing NC II"]);
    expect(names).not.toContain("Pipefitting NC II");
    expect(names).not.toContain("Welding NC II");
  });

  it("never leaks the admin review note or reviewer id", async () => {
    const a = await admin();
    const { userId } = await registerWorker({ email: "n@x.com", password: "secret123", fullName: "Nena" });
    await updateProfile(userId, { fullName: "Nena" });
    const skill = await prisma.skill.create({ data: { name: "Masonry NC II", category: "Masonry" } });
    const { credentialId } = await addSkillWithCredential(userId, {
      skillId: skill.id, credentialType: "TESDA_NC", certNumber: "NC-D",
    });
    await reviewCredential(a.id, credentialId, { decision: "VERIFIED", reviewNote: "internal only" });

    const profile = await prisma.workerProfile.findUniqueOrThrow({ where: { userId } });
    const worker = await getWorkerById(profile.id);

    const serialized = JSON.stringify(worker);
    expect(serialized).not.toContain("internal only");
    expect(serialized).not.toContain(a.id);
  });

  it("returns a worker with no verified skills as an empty list, not null", async () => {
    const { userId } = await registerWorker({ email: "e@x.com", password: "secret123", fullName: "Elena" });
    await updateProfile(userId, { fullName: "Elena" });
    const profile = await prisma.workerProfile.findUniqueOrThrow({ where: { userId } });

    const worker = await getWorkerById(profile.id);

    expect(worker).not.toBeNull();
    expect(worker!.verifiedSkills).toEqual([]);
  });

  it("returns null for an unknown id", async () => {
    expect(await getWorkerById("does-not-exist")).toBeNull();
  });
});
