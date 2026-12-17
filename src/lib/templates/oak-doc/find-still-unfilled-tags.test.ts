import { describe, expect, it } from "vitest";
import { buildDocx } from "./build-test-docx";
import { findStillUnfilledTags } from "./find-still-unfilled-tags";

const control = (text: string) =>
  '<w:p><w:sdt><w:sdtPr><w:tag w:val="company.name"/></w:sdtPr><w:sdtContent><w:r><w:t>' + text + "</w:t></w:r></w:sdtContent></w:sdt></w:p>";
const plain = (text: string) => "<w:p><w:r><w:t>" + text + "</w:t></w:r></w:p>";

describe("findStillUnfilledTags", () => {
  it.each([
    ["a control with a value", control("ZZ UX TEST Holdings"), []],
    ["an untouched control", control("[Company name]"), ["company.name"]],
    ["an emptied control", control(""), ["company.name"]],
    ["Word's prompt", control("Click here to enter text."), ["company.name"]],
    ["a control removed but its placeholder left as text", plain("[Company name]"), ["company.name"]],
    ["a control replaced by typed text", plain("ZZ UX TEST Holdings"), []],
  ])("judges %s", async (_name, body, expected) => {
    const before = await buildDocx({ body: control("[Company name]") });
    expect(await findStillUnfilledTags(before, await buildDocx({ body }), ["company.name"])).toMatchObject({ missing: expected });
  });

  it("keeps a field it has no earlier control for", async () => {
    const same = await buildDocx({ body: plain("Text") });
    expect(await findStillUnfilledTags(same, same, ["company.name"])).toMatchObject({ missing: ["company.name"] });
  });

  it.each([
    ["replaced by a name", plain("ZZ UX TEST Holdings"), []],
    ["left alone", plain("[Company name]"), ["company.name"]],
  ])("judges a placeholder left as text by an earlier save, then %s", async (_name, body, expected) => {
    const original = await buildDocx({ body: control("[Company name]") });
    const unwrapped = await buildDocx({ body: plain("[Company name]") });
    const first = await findStillUnfilledTags(original, unwrapped, ["company.name"]);
    const second = await findStillUnfilledTags(unwrapped, await buildDocx({ body }), first.missing, first.placeholderText);
    expect(second.missing).toEqual(expected);
  });

  it("does not hold on to an emptied field once its control is removed", async () => {
    const emptied = await buildDocx({ body: control("") });
    const after = await buildDocx({ body: plain("ZZ UX TEST Holdings") });
    expect((await findStillUnfilledTags(emptied, after, ["company.name"], { "company.name": ["[Company name]"] })).missing).toEqual([]);
  });
});
