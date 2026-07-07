import { NextRequest, NextResponse } from "next/server";
import { verifyToken, type TokenPayload } from "@mp/core";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function errorResponse(e: unknown) {
  const message = e instanceof Error ? e.message : "UNKNOWN";
  const status =
    message === "INVALID_CREDENTIALS" ? 401 :
    message === "FORBIDDEN" ? 403 :
    message === "EMAIL_TAKEN" ? 409 :
    message.endsWith("_NOT_FOUND") ? 404 : 400;
  return json({ error: message }, status);
}

export function requireAuth(req: NextRequest): TokenPayload {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new Error("INVALID_CREDENTIALS");
  return verifyToken(token);
}

export function requireAdmin(req: NextRequest): TokenPayload {
  const payload = requireAuth(req);
  if (payload.role !== "ADMIN") throw new Error("FORBIDDEN");
  return payload;
}
