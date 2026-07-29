import { NextRequest } from "next/server";
import { getWorkerById } from "@mp/core";
import { json, errorResponse } from "@/lib/http";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const worker = await getWorkerById(id);
    if (!worker) throw new Error("WORKER_NOT_FOUND");
    return json(worker);
  } catch (e) {
    return errorResponse(e);
  }
}
