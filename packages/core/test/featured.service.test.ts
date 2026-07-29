import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@mp/db";
import { resetDb } from "./setup";
import { registerWorker } from "../src/auth.service";
import { addSkillWithCredential } from "../src/skill.service";
import { reviewCredential } from "../src/verification.service";
import { updateProfile } from "../src/profile.service";
import { getFeaturedCredentials } from "../src/directory.service";

beforeEach(resetDb);

async function makeVerifiedWorker(opts: {
  email: string;
  fullName: string;
  city?: string;
  region?: string;
  skillName: string;
  category: string;
  certNumber: string;
}) {
  const admin = await prisma.user.upsert({
    where: { email: "admin@x.com" },
    create: { email: "admin@x.com", passwordHash: "x", role: "ADMIN" },
    update: {},
  });
  const { userId } = await registerWorker({ email: opts.email, password: "secret123", fullName: opts.fullName });
  await updateProfile(userId, {
    fullName: opts.fullName,
    city: opts.city,
    region: opts.region,
    primarySkillCategory: opts.category,
  });
  const skill = await prisma.skill.create({ data: { name: opts.skillName, category: opts.category } });
  const { credentialId } = await addSkillWithCredential(userId, {
    skillId: skill.id,
    credentialType: "TESDA_NC",
    certNumber: opts.certNumber,
  });
  await reviewCredential(admin.id, credentialId, { decision: "VERIFIED" });
  return { userId };
}

describe("getFeaturedCredentials", () => {
  it("returns verified workers with credential provenance", async () => {
    await makeVerifiedWorker({
      email: "j@x.com",
      fullName: "Juan Dela Cruz",
      city: "Cebu City",
      region: "Central Visayas",
      skillName: "Electrical Installation NC II",
      category: "Electrical",
      certNumber: "NC-1",
    });

    const featured = await getFeaturedCredentials(3);

    expect(featured).toHaveLength(1);
    expect(featured[0]).toMatchObject({
      fullName: "Juan Dela Cruz",
      city: "Cebu City",
      region: "Central Visayas",
      skillName: "Electrical Installation NC II",
      credentialType: "TESDA_NC",
    });
    expect(featured[0].verifiedAt).toBeInstanceOf(Date);
    expect(featured[0].id).toEqual(expect.any(String));
  });

  it("excludes workers whose credential is still pending", async () => {
    const { userId } = await registerWorker({ email: "p@x.com", password: "secret123", fullName: "Pedro" });
    await updateProfile(userId, { fullName: "Pedro", primarySkillCategory: "Plumbing" });
    const skill = await prisma.skill.create({ data: { name: "Plumbing NC II", category: "Plumbing" } });
    await addSkillWithCredential(userId, { skillId: skill.id, credentialType: "TESDA_NC", certNumber: "NC-2" });

    const featured = await getFeaturedCredentials(3);

    expect(featured).toHaveLength(0);
  });

  it("respects the limit and returns the most recently verified first", async () => {
    await makeVerifiedWorker({
      email: "a@w.com", fullName: "Ana Reyes", city: "Davao City",
      skillName: "Masonry NC II", category: "Masonry", certNumber: "NC-3",
    });
    await makeVerifiedWorker({
      email: "b@w.com", fullName: "Ben Cruz", city: "Iloilo City",
      skillName: "Carpentry NC II", category: "Carpentry", certNumber: "NC-4",
    });
    await makeVerifiedWorker({
      email: "c@w.com", fullName: "Cely Lim", city: "Baguio City",
      skillName: "Welding NC II", category: "Welding", certNumber: "NC-5",
    });

    const featured = await getFeaturedCredentials(2);

    expect(featured).toHaveLength(2);
    const [first, second] = featured;
    expect(first.verifiedAt.getTime()).toBeGreaterThanOrEqual(second.verifiedAt.getTime());
  });

  it("returns an empty array when nothing is verified yet", async () => {
    const featured = await getFeaturedCredentials(3);
    expect(featured).toEqual([]);
  });
});
