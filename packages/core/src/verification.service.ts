import { prisma } from "@mp/db";
import type { ReviewInput } from "@mp/shared";

export async function listPendingCredentials() {
  return prisma.credential.findMany({
    where: { reviewedAt: null, workerSkill: { verificationStatus: "PENDING" } },
    orderBy: { submittedAt: "desc" },
  });
}

export async function reviewCredential(adminId: string, credentialId: string, input: ReviewInput) {
  const credential = await prisma.credential.findUnique({ where: { id: credentialId } });
  if (!credential) throw new Error("CREDENTIAL_NOT_FOUND");
  if (credential.reviewedAt) throw new Error("ALREADY_REVIEWED");

  const [, workerSkill] = await prisma.$transaction([
    prisma.credential.update({
      where: { id: credentialId },
      data: { reviewedByAdminId: adminId, reviewNote: input.reviewNote ?? null, reviewedAt: new Date() },
    }),
    prisma.workerSkill.update({
      where: { id: credential.workerSkillId },
      data: {
        verificationStatus: input.decision,
        verifiedAt: input.decision === "VERIFIED" ? new Date() : null,
      },
    }),
  ]);

  return workerSkill;
}
