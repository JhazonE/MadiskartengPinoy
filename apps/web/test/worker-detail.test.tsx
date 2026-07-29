// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const apiFetch = vi.fn();
// The factory is hoisted, so the error class must be declared inside it.
vi.mock("@/lib/api-client", () => {
  class ApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
      super(message);
      this.name = "ApiError";
      this.status = status;
    }
  }
  return { apiFetch: (...a: unknown[]) => apiFetch(...a), ApiError };
});
import { WorkerDetail, type WorkerDetailData } from "@/components/worker/worker-detail";
import { ApiError } from "@/lib/api-client";

const WORKER: WorkerDetailData = {
  id: "wp1",
  fullName: "Juan Dela Cruz",
  phone: "09171234567",
  city: "Cebu City",
  region: "Central Visayas",
  bio: "Fifteen years wiring homes.",
  primarySkillCategory: "Electrical",
  verifiedSkills: [
    {
      id: "ws1",
      name: "Electrical Installation NC II",
      category: "Electrical",
      credentialType: "TESDA_NC",
      certNumber: "NC-12345",
      verifiedAt: "2026-07-21T00:00:00.000Z",
    },
  ],
};

beforeEach(() => {
  apiFetch.mockReset();
  // Default to a never-settling call so a test that renders before setting its
  // own implementation cannot strand a rejection with no handler attached.
  apiFetch.mockImplementation(() => new Promise(() => {}));
});

describe("WorkerDetail", () => {
  it("renders the profile, verified skill and its provenance", async () => {
    apiFetch.mockResolvedValue(WORKER);
    render(<WorkerDetail id="wp1" />);

    expect(await screen.findByRole("heading", { name: "Juan Dela Cruz" })).toBeTruthy();
    expect(screen.getByText("Electrical · Cebu City, Central Visayas")).toBeTruthy();
    expect(screen.getByText("Fifteen years wiring homes.")).toBeTruthy();
    expect(screen.getByText("Electrical Installation NC II")).toBeTruthy();
    expect(screen.getByText(/TESDA NC · checked/i)).toBeTruthy();
    expect(screen.getByText(/NC-12345/)).toBeTruthy();
  });

  it("offers a tel: link for the phone number", async () => {
    apiFetch.mockResolvedValue(WORKER);
    render(<WorkerDetail id="wp1" />);
    const call = await screen.findByRole("link", { name: /call 09171234567/i });
    expect(call.getAttribute("href")).toBe("tel:09171234567");
  });

  it("shows a not-found state for a 404, not an error banner", async () => {
    apiFetch.mockImplementation(() => Promise.reject(new ApiError("WORKER_NOT_FOUND", 404)));
    render(<WorkerDetail id="nope" />);
    expect(await screen.findByText(/isn't available/i)).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows an error alert when the request fails for another reason", async () => {
    apiFetch.mockImplementation(() => Promise.reject(new ApiError("BOOM", 500)));
    render(<WorkerDetail id="wp1" />);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/couldn't load this profile/i);
  });

  it("tells the worker when there is nothing verified yet", async () => {
    apiFetch.mockResolvedValue({ ...WORKER, verifiedSkills: [] });
    render(<WorkerDetail id="wp1" />);
    expect(await screen.findByText(/no verified credentials yet/i)).toBeTruthy();
  });

  it("handles a missing phone number without offering a call action", async () => {
    apiFetch.mockResolvedValue({ ...WORKER, phone: null });
    render(<WorkerDetail id="wp1" />);
    expect(await screen.findByText(/hasn't added a phone number/i)).toBeTruthy();
    expect(screen.queryByRole("link", { name: /call/i })).toBeNull();
  });
});
