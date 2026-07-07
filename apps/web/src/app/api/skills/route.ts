import { NextRequest } from "next/server";
import { addSkillSchema } from "@mp/shared";
import { addSkillWithCredential, listSkills } from "@mp/core";
import { json, errorResponse, requireAuth } from "@/lib/http";

export async function GET() {
  try {
    return json(await listSkills());
  } catch (e) {
    return errorResponse(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = requireAuth(req);
    const body = addSkillSchema.parse(await req.json());
    return json(await addSkillWithCredential(userId, body), 201);
  } catch (e) {
    return errorResponse(e);
  }
}
