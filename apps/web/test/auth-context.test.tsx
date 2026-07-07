// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { AuthProvider, useAuth } from "@/lib/auth-context";

function Probe() {
  const { session, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="role">{session?.role ?? "none"}</span>
      <button onClick={() => login({ token: "t", userId: "u", role: "WORKER" })}>login</button>
      <button onClick={logout}>logout</button>
    </div>
  );
}

beforeEach(() => localStorage.clear());

describe("auth-context", () => {
  it("logs in, persists to localStorage, and logs out", async () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    expect(screen.getByTestId("role").textContent).toBe("none");

    await act(async () => { screen.getByText("login").click(); });
    expect(screen.getByTestId("role").textContent).toBe("WORKER");
    expect(JSON.parse(localStorage.getItem("mp.session")!).role).toBe("WORKER");

    await act(async () => { screen.getByText("logout").click(); });
    expect(screen.getByTestId("role").textContent).toBe("none");
    expect(localStorage.getItem("mp.session")).toBeNull();
  });
});
