// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { AuthProvider } from "@/lib/auth-context";
import { NavBar } from "@/components/nav-bar";

beforeEach(() => localStorage.clear());

describe("NavBar", () => {
  it("shows log in and register links when logged out", () => {
    render(<AuthProvider><NavBar /></AuthProvider>);
    expect(screen.getByRole("link", { name: /log in/i })).toBeTruthy();
    expect(screen.getByRole("link", { name: /join as a worker/i })).toBeTruthy();
  });

  it("shows Dashboard and log out for a WORKER", () => {
    localStorage.setItem("mp.session", JSON.stringify({ token: "t", userId: "u", role: "WORKER" }));
    render(<AuthProvider><NavBar /></AuthProvider>);
    expect(screen.getByRole("link", { name: "Dashboard" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /log out/i })).toBeTruthy();
  });
});
