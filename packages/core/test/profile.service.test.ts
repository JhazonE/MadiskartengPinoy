import { describe, it, expect, beforeEach } from "vitest";
import { resetDb } from "./setup";
import { registerWorker } from "../src/auth.service";
import { updateProfile, getProfileByUserId } from "../src/profile.service";

beforeEach(resetDb);

describe("profile.service", () => {
  it("updates and reads back the profile", async () => {
    const { userId } = await registerWorker({ email: "j@x.com", password: "secret123", fullName: "Juan" });
    await updateProfile(userId, { fullName: "Juan Dela Cruz", city: "Cebu City", region: "Central Visayas", primarySkillCategory: "Electrical" });

    const profile = await getProfileByUserId(userId);
    expect(profile?.city).toBe("Cebu City");
    expect(profile?.primarySkillCategory).toBe("Electrical");
  });
});
