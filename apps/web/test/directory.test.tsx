// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const apiFetch = vi.fn();
vi.mock("@/lib/api-client", () => ({ apiFetch: (...a: unknown[]) => apiFetch(...a), ApiError: class extends Error {} }));
import { DirectoryView } from "@/components/directory/directory-view";

beforeEach(() => apiFetch.mockReset());

describe("DirectoryView", () => {
  it("renders worker cards with verified skill badges", async () => {
    apiFetch.mockResolvedValue([
      { id: "1", fullName: "Juan Dela Cruz", city: "Cebu City", region: "Central Visayas", primarySkillCategory: "Electrical", verifiedSkills: ["Electrical Installation NC II"] },
    ]);
    render(<DirectoryView />);
    expect(await screen.findByText("Juan Dela Cruz")).toBeTruthy();
    expect(screen.getByText("Electrical Installation NC II")).toBeTruthy();
  });

  it("shows an empty state when there are no results", async () => {
    apiFetch.mockResolvedValue([]);
    render(<DirectoryView />);
    expect(await screen.findByText(/no workers/i)).toBeTruthy();
  });

  it("passes the verifiedOnly filter into the query", async () => {
    apiFetch.mockResolvedValue([]);
    render(<DirectoryView />);
    await waitFor(() => expect(apiFetch).toHaveBeenCalled());
    apiFetch.mockClear();
    await userEvent.click(screen.getByLabelText(/verified only/i));
    await waitFor(() => expect(String(apiFetch.mock.calls.at(-1)?.[0])).toContain("verifiedOnly=true"));
  });
});
