import { prisma } from "@mp/db";
import type { DirectoryQuery } from "@mp/shared";

export async function searchWorkers(query: DirectoryQuery) {
  const profiles = await prisma.workerProfile.findMany({
    where: {
      fullName: query.q ? { contains: query.q, mode: "insensitive" } : undefined,
      region: query.region || undefined,
      city: query.city || undefined,
      primarySkillCategory: query.skillCategory || undefined,
      ...(query.verifiedOnly
        ? { skills: { some: { verificationStatus: "VERIFIED" } } }
        : {}),
    },
    include: { skills: { include: { skill: true } } },
  });

  return profiles.map((p) => ({
    id: p.id,
    fullName: p.fullName,
    city: p.city,
    region: p.region,
    primarySkillCategory: p.primarySkillCategory,
    verifiedSkills: p.skills
      .filter((s) => s.verificationStatus === "VERIFIED")
      .map((s) => s.skill.name),
  }));
}
