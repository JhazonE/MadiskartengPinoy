import { NextRequest } from "next/server";
import { listPendingCredentials } from "@mp/core";
import { json, errorResponse, requireAdmin } from "@/lib/http";

export async function GET(req: NextRequest) {
  try {
    requireAdmin(req);
    return json(await listPendingCredentials());
  } catch (e) {
    return errorResponse(e);
  }
}
