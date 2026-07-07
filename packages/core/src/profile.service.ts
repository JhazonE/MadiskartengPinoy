import { prisma } from "@mp/db";
import type { ProfileInput } from "@mp/shared";

export async function updateProfile(userId: string, input: ProfileInput) {
  return prisma.workerProfile.update({ where: { userId }, data: input });
}

export async function getProfileByUserId(userId: string) {
  return prisma.workerProfile.findUnique({
    where: { userId },
    include: { skills: { include: { skill: true } } },
  });
}
