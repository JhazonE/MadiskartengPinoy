import { describe, it, expect } from "vitest";
import { directoryQuerySchema, addSkillSchema } from "@mp/shared";

describe("directoryQuerySchema", () => {
  it("coerces the string \"false\" to false", () => {
    expect(directoryQuerySchema.parse({ verifiedOnly: "false" }).verifiedOnly).toBe(false);
  });

  it("coerces the string \"true\" to true", () => {
    expect(directoryQuerySchema.parse({ verifiedOnly: "true" }).verifiedOnly).toBe(true);
  });

  it("leaves verifiedOnly undefined when absent", () => {
    expect(directoryQuerySchema.parse({}).verifiedOnly).toBeUndefined();
  });
});

describe("addSkillSchema", () => {
  it("fails TESDA_NC without certNumber", () => {
    expect(() => addSkillSchema.parse({ skillId: "s1", credentialType: "TESDA_NC" })).toThrow();
  });

  it("succeeds TESDA_NC with certNumber", () => {
    expect(() =>
      addSkillSchema.parse({ skillId: "s1", credentialType: "TESDA_NC", certNumber: "NC-1" })
    ).not.toThrow();
  });

  it("succeeds CERTIFICATE with fileUrl", () => {
    expect(() =>
      addSkillSchema.parse({ skillId: "s1", credentialType: "CERTIFICATE", fileUrl: "https://x/y.pdf" })
    ).not.toThrow();
  });

  it("fails CERTIFICATE without fileUrl", () => {
    expect(() => addSkillSchema.parse({ skillId: "s1", credentialType: "CERTIFICATE" })).toThrow();
  });
});
