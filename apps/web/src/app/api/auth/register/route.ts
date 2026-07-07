import { NextRequest } from "next/server";
import { registerSchema } from "@mp/shared";
import { registerWorker } from "@mp/core";
import { json, errorResponse } from "@/lib/http";

export async function POST(req: NextRequest) {
  try {
    const body = registerSchema.parse(await req.json());
    return json(await registerWorker(body), 201);
  } catch (e) {
    return errorResponse(e);
  }
}
