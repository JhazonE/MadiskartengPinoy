// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const apiFetch = vi.fn();
vi.mock("@/lib/api-client", () => ({ apiFetch: (...a: unknown[]) => apiFetch(...a), ApiError: class extends Error {} }));
import { Hero } from "@/components/home/hero";

const FEATURED = [{
  id: "ws1",
  workerProfileId: "wp1",
  fullName: "Ramon Bautista",
  city: "Cebu City",
  region: "Central Visayas",
  skillName: "Electrical Installation NC II",
  skillCategory: "Electrical",
  credentialType: "TESDA_NC" as const,
  certNumber: "NC-1",
  verifiedAt: "2026-07-21T00:00:00.000Z",
}];

const SKILLS = [
  { id: "s1", name: "Electrical Installation NC II", category: "Electrical" },
  { id: "s2", name: "Wiring NC I", category: "Electrical" },
  { id: "s3", name: "Plumbing NC II", category: "Plumbing" },
];

function mockApi({ featured = FEATURED, skills = SKILLS } = {}) {
  apiFetch.mockImplementation((path: string) => {
    if (String(path).includes("/featured")) return Promise.resolve(featured);
    if (String(path).startsWith("/api/skills")) return Promise.resolve(skills);
    return Promise.resolve([]);
  });
}

beforeEach(() => apiFetch.mockReset());

describe("Hero", () => {
  it("shows a real verified credential once loaded", async () => {
    mockApi();
    render(<Hero onSearchName={vi.fn()} onPickCategory={vi.fn()} />);
    expect(await screen.findByText("Ramon Bautista")).toBeTruthy();
    expect(screen.getByText("Electrical Installation NC II")).toBeTruthy();
  });

  it("falls back to a placeholder when nothing is verified yet", async () => {
    mockApi({ featured: [] });
    render(<Hero onSearchName={vi.fn()} onPickCategory={vi.fn()} />);
    expect(await screen.findByText(/awaiting first verification/i)).toBeTruthy();
  });

  it("builds category chips from the catalog, deduplicated", async () => {
    mockApi();
    render(<Hero onSearchName={vi.fn()} onPickCategory={vi.fn()} />);
    expect(await screen.findByRole("button", { name: "Electrical" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Plumbing" })).toBeTruthy();
  });

  it("a category chip filters by category, never by name", async () => {
    mockApi();
    const onPickCategory = vi.fn();
    const onSearchName = vi.fn();
    render(<Hero onSearchName={onSearchName} onPickCategory={onPickCategory} />);
    await userEvent.click(await screen.findByRole("button", { name: "Electrical" }));
    expect(onPickCategory).toHaveBeenCalledWith("Electrical");
    expect(onSearchName).not.toHaveBeenCalled();
  });

  it("submitting the search field searches by name", async () => {
    mockApi();
    const onSearchName = vi.fn();
    render(<Hero onSearchName={onSearchName} onPickCategory={vi.fn()} />);
    await userEvent.type(screen.getByLabelText(/search workers by name/i), "Ramon");
    await userEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => expect(onSearchName).toHaveBeenCalledWith("Ramon"));
  });
});
