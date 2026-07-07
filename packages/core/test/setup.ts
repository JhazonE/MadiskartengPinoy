import { prisma } from "@mp/db";

export async function resetDb(): Promise<void> {
  await prisma.credential.deleteMany();
  await prisma.workerSkill.deleteMany();
  await prisma.workerProfile.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.user.deleteMany();
}
