import { describe, expect, it } from "vitest";
import { completionFailureReason } from "./completion-failure-reason";

const GENERIC = "Something went wrong while making the files. The details are in the server log.";

describe("completionFailureReason", () => {
  it("says which document changed since it was added", () => {
    expect(completionFailureReason("SOURCE_DIGEST_MISMATCH: Deed.pdf has changed since it was added to the envelope.")).toBe(
      "Deed.pdf has changed since it was added to the envelope.",
    );
  });

  it("keeps the missing-file line as it is", () => {
    expect(completionFailureReason("The file for Deed.pdf is missing.")).toBe("The file for Deed.pdf is missing.");
  });

  it("says a document is not a PDF", () => {
    expect(completionFailureReason("Only PDF documents can be signed.")).toBe("One of the documents is not a PDF.");
  });

  it("gives the generic line for anything else, with no path or internal text", () => {
    for (const raw of ["ENOENT /srv/x/y", "", null]) {
      const out = completionFailureReason(raw);
      expect(out).toBe(GENERIC);
      expect(out).not.toContain("/srv");
    }
  });

  it("never shows the internal code", () => {
    expect(completionFailureReason("SOURCE_DIGEST_MISMATCH: Deed.pdf has changed since")).not.toContain("SOURCE_DIGEST");
    expect(completionFailureReason("SOURCE_DIGEST_MISMATCH")).not.toContain("SOURCE_DIGEST");
  });
});
