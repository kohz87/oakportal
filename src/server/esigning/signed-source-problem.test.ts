import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { signedSourceProblem } from "./signed-source-problem";

describe("signedSourceProblem", () => {
  it("lets a document through only when it is final, not binned and still the very PDF that was added", () => {
    const state = fc.record({ status: fc.constantFrom("DRAFT", "FINALIZED", "ARCHIVED"), deletedAt: fc.constantFrom(null, new Date(0)), pdfSha256: fc.constantFrom(null, "a", "b") });
    fc.assert(
      fc.property(fc.option(state), fc.constantFrom("a", "b"), (source, hash) => {
        const same = source !== null && source.status === "FINALIZED" && source.deletedAt === null && source.pdfSha256 === hash;
        const problem = signedSourceProblem("ZZ.pdf", hash, source);
        expect(problem === null).toBe(same);
        if (problem) expect(problem).toMatch(/^ZZ\.pdf (is|was) .*(Restore|Unarchive|Finalise|add it again)/);
      }),
    );
  });
});
