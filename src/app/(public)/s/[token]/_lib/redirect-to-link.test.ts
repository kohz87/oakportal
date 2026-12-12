import { describe, expect, it } from "vitest";
import type { FieldProblem } from "@/server/esigning/public/plan-field-values";
import { parseFieldProblems } from "./parse-field-problems";
import { redirectToLink } from "./redirect-to-link";

describe("redirectToLink", () => {
  it("writes no more problems than the page reads back, keeping the first ones", () => {
    const problems: FieldProblem[] = Array.from({ length: 200 }, (_, i) => ({ fieldId: "f" + i, why: "required" }));
    const location = new URL(redirectToLink("made-up", "check", {}, problems).headers.get("location")!, "https://sign.kopi.example");
    const written = location.searchParams.getAll("f");
    expect(written).toHaveLength(50);
    expect(parseFieldProblems(written)).toEqual(problems.slice(0, 50));
  });
});
