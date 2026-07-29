// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { CredentialCard, type FeaturedCredentialData } from "@/components/home/credential-card";
import { initialsFrom } from "@/components/ui/avatar";

const base: FeaturedCredentialData = {
  id: "ws1",
  workerProfileId: "wp1",
  fullName: "Juan Dela Cruz",
  city: "Cebu City",
  region: "Central Visayas",
  skillName: "Electrical Installation NC II",
  skillCategory: "Electrical",
  credentialType: "TESDA_NC",
  certNumber: "NC-12345",
  verifiedAt: "2026-07-21T00:00:00.000Z",
};

describe("CredentialCard", () => {
  it("shows the worker, skill and credential provenance", () => {
    render(<CredentialCard credential={base} />);
    expect(screen.getByText("Juan Dela Cruz")).toBeTruthy();
    expect(screen.getByText("Cebu City, Central Visayas")).toBeTruthy();
    expect(screen.getByText("Electrical Installation NC II")).toBeTruthy();
    expect(screen.getByText("TESDA NC")).toBeTruthy();
    expect(screen.getByText("NC-12345")).toBeTruthy();
    expect(screen.getByText("Verified")).toBeTruthy();
  });

  it("omits the cert number row when there is none", () => {
    render(<CredentialCard credential={{ ...base, certNumber: null }} />);
    expect(screen.queryByText(/cert no/i)).toBeNull();
  });

  it("renders without a location when city and region are missing", () => {
    render(<CredentialCard credential={{ ...base, city: null, region: null }} />);
    expect(screen.getByText("Juan Dela Cruz")).toBeTruthy();
  });
});

describe("initialsFrom", () => {
  it("takes the first letter of the first two words", () => {
    expect(initialsFrom("Juan Dela Cruz")).toBe("JD");
  });

  it("handles a single word", () => {
    expect(initialsFrom("Juan")).toBe("J");
  });

  it("falls back for an empty name", () => {
    expect(initialsFrom("   ")).toBe("?");
  });
});
