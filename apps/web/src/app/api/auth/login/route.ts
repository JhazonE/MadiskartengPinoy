import { NextRequest } from "next/server";
import { loginSchema } from "@mp/shared";
import { login } from "@mp/core";
import { json, errorResponse } from "@/lib/http";

export async function POST(req: NextRequest) {
  try {
    const body = loginSchema.parse(await req.json());
    return json(await login(body));
  } catch (e) {
    return errorResponse(e);
  }
}
