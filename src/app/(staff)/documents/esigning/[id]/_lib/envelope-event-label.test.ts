import { describe, expect, it } from "vitest";
import { eventLabel } from "./envelope-event-label";
import { artifactKindLabel } from "./artifact-kind-label";

describe("envelope wording", () => {
  it("names each audit action, and shows unknown actions as they are", () => {
    expect(eventLabel("SENT")).toBe("Link sent");
    expect(eventLabel("SOMETHING_NEW")).toBe("SOMETHING_NEW");
  });

  it("shows a staff unlock as Signer unlocked, not as a draft change", () => {
    expect(eventLabel("CORRECTED")).toBe("Draft changed");
    expect(eventLabel("CORRECTED", "unlocked")).toBe("Signer unlocked");
    expect(eventLabel("CORRECTED", "email")).toBe("Signer email corrected");
  });

  it("names each issued artifact kind", () => {
    expect(artifactKindLabel("CERTIFICATE")).toBe("Certificate");
    expect(artifactKindLabel("PACKAGE_DOCUMENTS")).toBe("Package of documents");
  });
});
