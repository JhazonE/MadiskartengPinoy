import { NextRequest } from "next/server";
import { profileSchema } from "@mp/shared";
import { updateProfile, getProfileByUserId } from "@mp/core";
import { json, errorResponse, requireAuth } from "@/lib/http";

export async function GET(req: NextRequest) {
  try {
    const { userId } = requireAuth(req);
    return json(await getProfileByUserId(userId));
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { userId } = requireAuth(req);
    const body = profileSchema.parse(await req.json());
    return json(await updateProfile(userId, body));
  } catch (e) {
    return errorResponse(e);
  }
}
