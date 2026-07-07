// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const apiFetch = vi.fn();
vi.mock("@/lib/api-client", () => ({ apiFetch: (...a: unknown[]) => apiFetch(...a), ApiError: class extends Error {} }));
import { ProfileForm } from "@/components/worker/profile-form";

beforeEach(() => apiFetch.mockReset());

describe("ProfileForm", () => {
  it("submits updated profile fields via PUT /api/profile", async () => {
    apiFetch.mockResolvedValue({});
    const onSaved = vi.fn();
    render(<ProfileForm token="t" onSaved={onSaved} initial={{ fullName: "Juan", phone: "", region: "", city: "", bio: "", primarySkillCategory: "" }} />);
    await userEvent.clear(screen.getByLabelText("City"));
    await userEvent.type(screen.getByLabelText("City"), "Cebu City");
    await userEvent.click(screen.getByRole("button", { name: "Save profile" }));
    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("/api/profile", expect.objectContaining({ method: "PUT", token: "t", body: expect.objectContaining({ city: "Cebu City", fullName: "Juan" }) })));
    expect(onSaved).toHaveBeenCalled();
  });

  it("blocks submit when full name is empty", async () => {
    render(<ProfileForm token="t" onSaved={vi.fn()} initial={{ fullName: "", phone: "", region: "", city: "", bio: "", primarySkillCategory: "" }} />);
    await userEvent.click(screen.getByRole("button", { name: "Save profile" }));
    expect(apiFetch).not.toHaveBeenCalled();
    expect(await screen.findByText(/full name is required/i)).toBeTruthy();
  });
});
