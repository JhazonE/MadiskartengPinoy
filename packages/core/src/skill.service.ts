import { prisma } from "@mp/db";
import type { AddSkillInput } from "@mp/shared";

export async function addSkillWithCredential(userId: string, input: AddSkillInput) {
  const profile = await prisma.workerProfile.findUnique({ where: { userId } });
  if (!profile) throw new Error("PROFILE_NOT_FOUND");

  const workerSkill = await prisma.workerSkill.upsert({
    where: { workerProfileId_skillId: { workerProfileId: profile.id, skillId: input.skillId } },
    update: { verificationStatus: "PENDING", verifiedAt: null },
    create: { workerProfileId: profile.id, skillId: input.skillId, verificationStatus: "PENDING" },
  });

  const credential = await prisma.credential.create({
    data: {
      workerSkillId: workerSkill.id,
      type: input.credentialType,
      fileUrl: input.fileUrl ?? null,
      certNumber: input.certNumber ?? null,
    },
  });

  return { workerSkillId: workerSkill.id, credentialId: credential.id };
}

export async function listSkills() {
  return prisma.skill.findMany({
    select: { id: true, name: true, category: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
}
