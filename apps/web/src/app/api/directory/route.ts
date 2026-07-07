import { NextRequest } from "next/server";
import { directoryQuerySchema } from "@mp/shared";
import { searchWorkers } from "@mp/core";
import { json, errorResponse } from "@/lib/http";

export async function GET(req: NextRequest) {
  try {
    const params = Object.fromEntries(req.nextUrl.searchParams);
    const query = directoryQuerySchema.parse(params);
    return json(await searchWorkers(query));
  } catch (e) {
    return errorResponse(e);
  }
}
