import { describe, it, expect, vi, beforeEach } from "vitest";
import { apiFetch, ApiError } from "@/lib/api-client";

beforeEach(() => vi.restoreAllMocks());

describe("apiFetch", () => {
  it("returns parsed JSON on success and sends the bearer token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json" } })
    );
    vi.stubGlobal("fetch", fetchMock);

    const data = await apiFetch<{ ok: boolean }>("/api/profile", { token: "t1" });
    expect(data).toEqual({ ok: true });
    const headers = fetchMock.mock.calls[0][1].headers;
    expect(headers.Authorization).toBe("Bearer t1");
  });

  it("throws ApiError with status and message on non-2xx", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: "EMAIL_TAKEN" }), { status: 409, headers: { "content-type": "application/json" } })
    ));
    await expect(apiFetch("/api/auth/register", { method: "POST", body: {} })).rejects.toMatchObject({
      name: "ApiError", status: 409, message: "EMAIL_TAKEN",
    });
    expect(await apiFetch("/x").catch((e) => e instanceof ApiError)).toBe(true);
  });
});
