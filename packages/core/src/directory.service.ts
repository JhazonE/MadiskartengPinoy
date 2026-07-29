import { prisma } from "@mp/db";
import type { DirectoryQuery } from "@mp/shared";
import type { CredentialType } from "@mp/db";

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

export interface WorkerDetailSkill {
  id: string;
  name: string;
  category: string;
  credentialType: CredentialType | null;
  certNumber: string | null;
  verifiedAt: Date | null;
}

export interface WorkerDetail {
  id: string;
  fullName: string;
  phone: string | null;
  city: string | null;
  region: string | null;
  bio: string | null;
  primarySkillCategory: string | null;
  verifiedSkills: WorkerDetailSkill[];
}

/**
 * Public worker profile. Only VERIFIED skills are returned, and credential
 * fields are picked explicitly so admin review notes and reviewer ids can
 * never reach this surface. Returns null when the id is unknown.
 */
export async function getWorkerById(id: string): Promise<WorkerDetail | null> {
  const profile = await prisma.workerProfile.findUnique({
    where: { id },
    select: {
      id: true,
      fullName: true,
      phone: true,
      city: true,
      region: true,
      bio: true,
      primarySkillCategory: true,
      skills: {
        where: { verificationStatus: "VERIFIED" },
        orderBy: { verifiedAt: "desc" },
        select: {
          id: true,
          verifiedAt: true,
          skill: { select: { name: true, category: true } },
          credentials: {
            where: { reviewedAt: { not: null } },
            orderBy: { reviewedAt: "desc" },
            take: 1,
            select: { type: true, certNumber: true },
          },
        },
      },
    },
  });

  if (!profile) return null;

  return {
    id: profile.id,
    fullName: profile.fullName,
    phone: profile.phone,
    city: profile.city,
    region: profile.region,
    bio: profile.bio,
    primarySkillCategory: profile.primarySkillCategory,
    verifiedSkills: profile.skills.map((s) => ({
      id: s.id,
      name: s.skill.name,
      category: s.skill.category,
      credentialType: s.credentials[0]?.type ?? null,
      certNumber: s.credentials[0]?.certNumber ?? null,
      verifiedAt: s.verifiedAt,
    })),
  };
}

export interface FeaturedCredential {
  id: string;
  workerProfileId: string;
  fullName: string;
  city: string | null;
  region: string | null;
  skillName: string;
  skillCategory: string;
  credentialType: CredentialType;
  certNumber: string | null;
  verifiedAt: Date;
}

/**
 * Verified credentials for the home hero, most recently verified first.
 * Public and read-only: only VERIFIED skills are ever returned, so a pending
 * or rejected credential can never surface on the landing page.
 */
export async function getFeaturedCredentials(limit = 3): Promise<FeaturedCredential[]> {
  const take = Math.max(0, Math.trunc(limit));
  if (take === 0) return [];

  const skills = await prisma.workerSkill.findMany({
    where: { verificationStatus: "VERIFIED", verifiedAt: { not: null } },
    orderBy: { verifiedAt: "desc" },
    take,
    include: {
      skill: true,
      workerProfile: true,
      credentials: {
        where: { reviewedAt: { not: null } },
        orderBy: { reviewedAt: "desc" },
        take: 1,
      },
    },
  });

  return skills.flatMap((s) => {
    const credential = s.credentials[0];
    if (!credential || !s.verifiedAt) return [];
    return [{
      id: s.id,
      workerProfileId: s.workerProfileId,
      fullName: s.workerProfile.fullName,
      city: s.workerProfile.city,
      region: s.workerProfile.region,
      skillName: s.skill.name,
      skillCategory: s.skill.category,
      credentialType: credential.type,
      certNumber: credential.certNumber,
      verifiedAt: s.verifiedAt,
    }];
  });
}
