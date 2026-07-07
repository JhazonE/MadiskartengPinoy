import { NextRequest } from "next/server";
import { reviewSchema } from "@mp/shared";
import { reviewCredential } from "@mp/core";
import { json, errorResponse, requireAdmin } from "@/lib/http";

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { userId } = requireAdmin(req);
    const { id } = await ctx.params;
    const body = reviewSchema.parse(await req.json());
    return json(await reviewCredential(userId, id, body));
  } catch (e) {
    return errorResponse(e);
  }
}
