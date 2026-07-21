// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const apiFetch = vi.fn();
vi.mock("@/lib/api-client", () => ({ apiFetch: (...a: unknown[]) => apiFetch(...a), ApiError: class extends Error {} }));
import { AddSkillModal } from "@/components/worker/add-skill-modal";

beforeEach(() => apiFetch.mockReset());

describe("AddSkillModal", () => {
  it("requires certNumber for a TESDA_NC credential (refine enforced)", async () => {
    apiFetch.mockResolvedValueOnce([{ id: "s1", name: "Plumbing NC II", category: "Plumbing" }]); // GET /api/skills
    render(<AddSkillModal token="t" onAdded={vi.fn()} onClose={vi.fn()} />);
    await screen.findByRole("option", { name: "Plumbing NC II" });
    await userEvent.selectOptions(screen.getByLabelText("Skill"), "s1");
    await userEvent.selectOptions(screen.getByLabelText("Credential type"), "TESDA_NC");
    await userEvent.click(screen.getByRole("button", { name: "Submit for verification" }));
    // only the GET happened, POST blocked by validation
    expect(apiFetch).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/certnumber|cert number|required/i)).toBeTruthy();
  });

  it("submits a valid TESDA_NC credential and calls onAdded", async () => {
    apiFetch.mockResolvedValueOnce([{ id: "s1", name: "Plumbing NC II", category: "Plumbing" }]);
    apiFetch.mockResolvedValueOnce({ workerSkillId: "ws1", credentialId: "c1" });
    const onAdded = vi.fn();
    render(<AddSkillModal token="t" onAdded={onAdded} onClose={vi.fn()} />);
    await screen.findByRole("option", { name: "Plumbing NC II" });
    await userEvent.selectOptions(screen.getByLabelText("Skill"), "s1");
    await userEvent.selectOptions(screen.getByLabelText("Credential type"), "TESDA_NC");
    await userEvent.type(screen.getByLabelText(/certificate number/i), "NC-12345");
    await userEvent.click(screen.getByRole("button", { name: "Submit for verification" }));
    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("/api/skills", expect.objectContaining({ method: "POST", token: "t", body: expect.objectContaining({ skillId: "s1", credentialType: "TESDA_NC", certNumber: "NC-12345" }) })));
    expect(onAdded).toHaveBeenCalled();
  });
});
