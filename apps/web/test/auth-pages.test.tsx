// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, push: replace }) }));
const apiFetch = vi.fn();
vi.mock("@/lib/api-client", () => ({ apiFetch: (...a: unknown[]) => apiFetch(...a), ApiError: class extends Error {} }));

import { AuthProvider } from "@/lib/auth-context";
import LoginPage from "@/app/login/page";

beforeEach(() => { localStorage.clear(); replace.mockClear(); apiFetch.mockReset(); });

describe("LoginPage", () => {
  it("shows a validation error for an invalid email and does not call the API", async () => {
    render(<AuthProvider><LoginPage /></AuthProvider>);
    await userEvent.type(screen.getByLabelText("Email"), "not-an-email");
    await userEvent.type(screen.getByLabelText("Password"), "secret123");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect(apiFetch).not.toHaveBeenCalled();
    expect(await screen.findByText(/invalid/i)).toBeTruthy();
  });

  it("logs in and redirects a WORKER to /dashboard", async () => {
    apiFetch.mockResolvedValue({ token: "t", userId: "u", role: "WORKER" });
    render(<AuthProvider><LoginPage /></AuthProvider>);
    await userEvent.type(screen.getByLabelText("Email"), "juan@x.com");
    await userEvent.type(screen.getByLabelText("Password"), "secret123");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
    expect(JSON.parse(localStorage.getItem("mp.session")!).role).toBe("WORKER");
  });
});
