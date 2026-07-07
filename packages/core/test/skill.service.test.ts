import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@mp/db";
import { resetDb } from "./setup";
import { registerWorker } from "../src/auth.service";
import { addSkillWithCredential, listSkills } from "../src/skill.service";

beforeEach(resetDb);

async function seedSkill() {
  return prisma.skill.create({ data: { name: "Electrical Installation NC II", category: "Electrical" } });
}

describe("skill.service", () => {
  it("adds a skill with a TESDA credential in PENDING status", async () => {
    const { userId } = await registerWorker({ email: "j@x.com", password: "secret123", fullName: "Juan" });
    const skill = await seedSkill();

    const res = await addSkillWithCredential(userId, {
      skillId: skill.id,
      credentialType: "TESDA_NC",
      certNumber: "NC-12345",
    });

    const ws = await prisma.workerSkill.findUnique({ where: { id: res.workerSkillId } });
    expect(ws?.verificationStatus).toBe("PENDING");
    const cred = await prisma.credential.findUnique({ where: { id: res.credentialId } });
    expect(cred?.certNumber).toBe("NC-12345");
  });
});

describe("listSkills", () => {
  it("returns all skills ordered by category then name", async () => {
    await prisma.skill.create({ data: { name: "Plumbing NC II", category: "Plumbing" } });
    await prisma.skill.create({ data: { name: "Arc Welding NC II", category: "Welding" } });
    await prisma.skill.create({ data: { name: "Electrical Installation NC II", category: "Electrical" } });

    const skills = await listSkills();
    expect(skills.map((s) => s.category)).toEqual(["Electrical", "Plumbing", "Welding"]);
    expect(skills[0]).toMatchObject({ name: "Electrical Installation NC II", category: "Electrical" });
    expect(skills[0].id).toBeTruthy();
  });
});
