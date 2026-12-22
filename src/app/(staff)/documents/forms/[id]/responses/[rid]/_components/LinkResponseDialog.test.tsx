import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(join(process.cwd(), "src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/LinkResponseDialog.tsx"), "utf8");

describe("LinkResponseDialog", () => {
  it("has the company box select the old name, so typing replaces it", () => {
    expect(source).toMatch(/<CompanyPicker[^>]*\bselectOnFocus\b/s);
  });
});
