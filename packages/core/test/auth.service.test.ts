import { describe, it, expect, beforeEach } from "vitest";
import { resetDb } from "./setup";
import { registerWorker, login } from "../src/auth.service";

beforeEach(resetDb);

describe("auth.service", () => {
  it("registers a worker and logs in", async () => {
    const reg = await registerWorker({ email: "juan@x.com", password: "secret123", fullName: "Juan Dela Cruz" });
    expect(reg.token).toBeTruthy();

    const res = await login({ email: "juan@x.com", password: "secret123" });
    expect(res.role).toBe("WORKER");
    expect(res.userId).toBe(reg.userId);
  });

  it("rejects duplicate email", async () => {
    await registerWorker({ email: "dup@x.com", password: "secret123", fullName: "A" });
    await expect(
      registerWorker({ email: "dup@x.com", password: "secret123", fullName: "B" })
    ).rejects.toThrow("EMAIL_TAKEN");
  });

  it("rejects wrong password", async () => {
    await registerWorker({ email: "juan@x.com", password: "secret123", fullName: "Juan" });
    await expect(login({ email: "juan@x.com", password: "nope" })).rejects.toThrow("INVALID_CREDENTIALS");
  });
});
