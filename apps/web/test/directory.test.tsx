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

  it("shows an error alert, not an empty state, when the request fails", async () => {
    // Only the directory request fails; the skills catalog still resolves.
    apiFetch.mockImplementation((path: string) =>
      String(path).startsWith("/api/directory")
        ? Promise.reject(new Error("network down"))
        : Promise.resolve([]),
    );
    render(<DirectoryView />);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/couldn't load the directory/i);
    expect(screen.queryByText(/no workers match/i)).toBeNull();
  });

  it("populates the category dropdown from the skills catalog", async () => {
    apiFetch.mockImplementation((path: string) => {
      if (String(path).startsWith("/api/skills")) {
        return Promise.resolve([
          { id: "s1", name: "Electrical Installation NC II", category: "Electrical" },
          { id: "s2", name: "Pipefitting NC II", category: "Plumbing" },
          { id: "s3", name: "Wiring NC I", category: "Electrical" },
        ]);
      }
      return Promise.resolve([]);
    });
    render(<DirectoryView />);
    const select = await screen.findByLabelText(/skill category/i);
    await waitFor(() => expect(screen.getByRole("option", { name: "Electrical" })).toBeTruthy());
    // Deduplicated: two Electrical skills yield one option.
    expect(select.querySelectorAll("option")).toHaveLength(3);
  });

  it("passes the verifiedOnly filter into the query", async () => {
    apiFetch.mockResolvedValue([]);
    render(<DirectoryView />);
    await waitFor(() => expect(apiFetch).toHaveBeenCalled());
    apiFetch.mockClear();
    await userEvent.click(screen.getByRole("switch", { name: /verified only/i }));
    await waitFor(() => expect(String(apiFetch.mock.calls.at(-1)?.[0])).toContain("verifiedOnly=true"));
  });
});
