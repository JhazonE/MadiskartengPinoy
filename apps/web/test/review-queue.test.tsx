// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const apiFetch = vi.fn();
vi.mock("@/lib/api-client", () => ({ apiFetch: (...a: unknown[]) => apiFetch(...a), ApiError: class extends Error {} }));
import { ReviewQueue } from "@/components/admin/review-queue";

beforeEach(() => apiFetch.mockReset());

describe("ReviewQueue", () => {
  it("lists pending credentials and approves one", async () => {
    apiFetch.mockResolvedValueOnce([{ id: "c1", type: "TESDA_NC", fileUrl: null, certNumber: "NC-1", submittedAt: new Date().toISOString() }]);
    render(<ReviewQueue token="admintoken" />);
    expect(await screen.findByText("NC-1")).toBeTruthy();

    apiFetch.mockResolvedValueOnce({ verificationStatus: "VERIFIED" }); // POST review
    apiFetch.mockResolvedValueOnce([]); // reload -> empty
    await userEvent.click(screen.getByRole("button", { name: "Approve" }));
    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("/api/admin/verifications/c1", expect.objectContaining({ method: "POST", token: "admintoken", body: { decision: "VERIFIED" } })));
    expect(await screen.findByText(/no pending/i)).toBeTruthy();
  });

  it("shows an empty state when the queue is clear", async () => {
    apiFetch.mockResolvedValueOnce([]);
    render(<ReviewQueue token="admintoken" />);
    expect(await screen.findByText(/no pending/i)).toBeTruthy();
  });
});
