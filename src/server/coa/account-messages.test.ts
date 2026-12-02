import { describe, expect, it } from "vitest";
import { createAccountSchema } from "./schemas";

function messages(input: object): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of createAccountSchema.safeParse(input).error?.issues ?? []) (out[issue.path.join(".")] ??= []).push(issue.message);
  return out;
}

describe("chart of accounts messages", () => {
  it("every message ends with a full stop", () => {
    const all = Object.values(messages({ code: "", name: "", accountType: "ASSET" })).flat();
    all.push(...Object.values(messages({ code: "-x", name: "n".repeat(201), accountType: "ASSET" })).flat());
    expect(all.length).toBeGreaterThanOrEqual(4);
    for (const message of all) expect(message).toMatch(/\.$/);
  });
  it("says what is missing for a blank code and name", () => {
    expect(messages({ code: "", name: "", accountType: "ASSET" })).toEqual({ code: ["Enter the account code."], name: ["Enter a name."] });
  });
});
