import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { signFormQuestion } from "../../scripts/e2e/lib/sign-form-question.mjs";

const source = (path: string) => readFileSync(new URL("../../" + path, import.meta.url), "utf8");
const PUBLIC = "src/app/(public)/f/[publicId]/_components/";

// The words the browser flows look for when they sign. No browser here: each must still be on the screen's own source.
describe("signing a public form in the browser flows", () => {
  it("looks only for words the signature box and its dialog still show", async () => {
    const asked: string[] = [];
    const locator: Record<string, unknown> = {};
    const find = (...found: unknown[]) => {
      for (const part of found) {
        if (typeof part === "string") asked.push(part);
        else if (part && typeof part === "object" && "name" in part) asked.push((part as { name: string }).name);
      }
      return locator;
    };
    Object.assign(locator, { getByText: find, getByLabel: find, getByRole: (_role: string, options: unknown) => find(options), click: async () => {}, fill: async () => {}, waitFor: async () => {} });
    await signFormQuestion(locator as never, "ZZ UX TEST");
    const shown = [PUBLIC + "PublicFormSignatureControl.tsx", PUBLIC + "PublicSignatureDialog.tsx", "src/app/(public)/s/[token]/_components/TypePad.tsx"].map(source).join("\n");
    expect(asked.filter((words) => words !== "ZZ UX TEST" && !shown.includes(words))).toEqual([]);
    expect(asked).toContain("Click here to draw, type or upload your signature");
  });

  it.each(["f17-automation-records", "f18-automation-documents"])("%s signs with that step, not the removed name box", (flow) => {
    const text = source("scripts/e2e/flows/" + flow + ".mjs");
    expect(text).toContain("await signFormQuestion(form, ");
    expect(text).not.toContain("Type your name");
  });
});
