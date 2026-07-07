import { prisma } from "@mp/db";
import type { RegisterInput, LoginInput } from "@mp/shared";
import { hashPassword, verifyPassword } from "./password";
import { signToken } from "./token";

export async function registerWorker(input: RegisterInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new Error("EMAIL_TAKEN");

  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      role: "WORKER",
      profile: { create: { fullName: input.fullName } },
    },
  });
  return { token: signToken({ userId: user.id, role: "WORKER" }), userId: user.id };
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) throw new Error("INVALID_CREDENTIALS");
  const ok = await verifyPassword(input.password, user.passwordHash);
  if (!ok) throw new Error("INVALID_CREDENTIALS");
  return { token: signToken({ userId: user.id, role: user.role }), userId: user.id, role: user.role };
}
