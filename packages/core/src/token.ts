import jwt from "jsonwebtoken";

export interface TokenPayload {
  userId: string;
  role: "WORKER" | "ADMIN";
}

function secret(): string {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET not set");
  return s;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, secret(), { expiresIn: "7d" });
}

export function verifyToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, secret()) as jwt.JwtPayload;
  return { userId: decoded.userId as string, role: decoded.role as "WORKER" | "ADMIN" };
}
