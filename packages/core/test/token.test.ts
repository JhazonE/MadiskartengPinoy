import { describe, it, expect } from "vitest";
import { signToken, verifyToken } from "../src/token";

describe("token", () => {
  it("round-trips a payload", () => {
    const token = signToken({ userId: "u1", role: "ADMIN" });
    const decoded = verifyToken(token);
    expect(decoded.userId).toBe("u1");
    expect(decoded.role).toBe("ADMIN");
  });

  it("throws on a tampered token", () => {
    expect(() => verifyToken("not.a.token")).toThrow("INVALID_CREDENTIALS");
  });
});
