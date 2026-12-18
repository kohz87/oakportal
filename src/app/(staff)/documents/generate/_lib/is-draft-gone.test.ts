import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isDraftGone } from "./is-draft-gone";

describe("isDraftGone", () => {
  it("is true only for the draft services' not-found refusal", () => {
    expect(isDraftGone({ error: "Draft not found." })).toBe(true);
    expect(isDraftGone({ error: "Something went wrong. Try again." })).toBe(false);
  });

  it.each(["save-wizard-draft.ts", "delete-wizard-draft.ts"])("matches the words %s refuses with", (file) => {
    const source = readFileSync(join(process.cwd(), "src/server/generation/drafts", file), "utf8");
    expect(source).toContain('new NotFoundError("Draft not found.")');
  });
});
