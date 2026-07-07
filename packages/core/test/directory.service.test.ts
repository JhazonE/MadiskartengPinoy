import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@mp/db";
import { resetDb } from "./setup";
import { registerWorker } from "../src/auth.service";
import { addSkillWithCredential } from "../src/skill.service";
import { reviewCredential } from "../src/verification.service";
import { updateProfile } from "../src/profile.service";
import { searchWorkers } from "../src/directory.service";

beforeEach(resetDb);

describe("directory.service", () => {
  it("returns verified workers filtered by category", async () => {
    const admin = await prisma.user.create({ data: { email: "a@x.com", passwordHash: "x", role: "ADMIN" } });
    const { userId } = await registerWorker({ email: "j@x.com", password: "secret123", fullName: "Juan" });
    await updateProfile(userId, { fullName: "Juan", city: "Cebu City", primarySkillCategory: "Electrical" });
    const skill = await prisma.skill.create({ data: { name: "Electrical NC II", category: "Electrical" } });
    const { credentialId } = await addSkillWithCredential(userId, { skillId: skill.id, credentialType: "TESDA_NC", certNumber: "NC-1" });
    await reviewCredential(admin.id, credentialId, { decision: "VERIFIED" });

    const results = await searchWorkers({ skillCategory: "Electrical", verifiedOnly: true });
    expect(results).toHaveLength(1);
    expect(results[0].verifiedSkills).toContain("Electrical NC II");
  });

  it("excludes workers with no verified skill when verifiedOnly", async () => {
    const { userId } = await registerWorker({ email: "p@x.com", password: "secret123", fullName: "Pedro" });
    await updateProfile(userId, { fullName: "Pedro", primarySkillCategory: "Plumbing" });
    const skill = await prisma.skill.create({ data: { name: "Plumbing NC II", category: "Plumbing" } });
    await addSkillWithCredential(userId, { skillId: skill.id, credentialType: "TESDA_NC", certNumber: "NC-2" });

    const results = await searchWorkers({ verifiedOnly: true });
    expect(results).toHaveLength(0);
  });
});
