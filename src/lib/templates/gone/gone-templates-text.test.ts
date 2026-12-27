import { expect, it } from "vitest";
import { goneTemplatesText } from "./gone-templates-text";

it("says which templates cannot be used and why, a sentence for each reason", () => {
  const bin = (name: string) => ({ id: name, name, why: "bin" as const });
  expect(goneTemplatesText([])).toBe("");
  expect(goneTemplatesText([bin("ZZ A")])).toBe("ZZ A is in the recycle bin.");
  expect(goneTemplatesText([bin("ZZ A"), { id: "b", name: "ZZ B", why: "off" }, bin("ZZ C"), { id: "d", name: null, why: "gone" }])).toBe("ZZ A and ZZ C are in the recycle bin. ZZ B is turned off. A template is not there any more.");
  expect(goneTemplatesText([{ id: "e", name: "ZZ E", why: "empty" }])).toBe("ZZ E is still empty.");
  expect(goneTemplatesText(["1", "2", "3", "4", "5"].map(bin))).toBe("1, 2, 3 and 2 more are in the recycle bin.");
});
