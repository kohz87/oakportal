import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isDraftGone } from "./is-draft-gone";

describe("isDraftGone", () => {
  it("is true only for the draft services' not-found refusal", () => {
    expect(isDraftGone({ error: "Draft not found." })).toBe(true);
    expect(isDraftGone({ error: "Something went wrong. Try again." })).toBe(false);
  });

  it("matches the words delete-wizard-draft.ts refuses with", () => {
    const source = readFileSync(join(process.cwd(), "src/server/generation/drafts/delete-wizard-draft.ts"), "utf8");
    expect(source).toContain('new NotFoundError("Draft not found.")');
  });
});
