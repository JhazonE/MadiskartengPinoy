import { getFeaturedCredentials } from "@mp/core";
import { json, errorResponse } from "@/lib/http";

export async function GET() {
  try {
    return json(await getFeaturedCredentials(3));
  } catch (e) {
    return errorResponse(e);
  }
}
