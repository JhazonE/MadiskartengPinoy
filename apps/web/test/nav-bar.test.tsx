// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { AuthProvider } from "@/lib/auth-context";
import { NavBar } from "@/components/nav-bar";

beforeEach(() => localStorage.clear());

describe("NavBar", () => {
  it("shows Login and Register when logged out", () => {
    render(<AuthProvider><NavBar /></AuthProvider>);
    expect(screen.getByText("Login")).toBeTruthy();
    expect(screen.getByText("Register")).toBeTruthy();
  });

  it("shows Dashboard and Logout for a WORKER", () => {
    localStorage.setItem("mp.session", JSON.stringify({ token: "t", userId: "u", role: "WORKER" }));
    render(<AuthProvider><NavBar /></AuthProvider>);
    expect(screen.getByText("Dashboard")).toBeTruthy();
    expect(screen.getByText("Logout")).toBeTruthy();
  });
});
