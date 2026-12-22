import { describe, expect, it } from "vitest";
import { fakeControl } from "../../../../../../tests/helpers/fake-control";
import { fakeForm } from "../../../../../../tests/helpers/fake-form";
import { fakeRow } from "../../../../../../tests/helpers/fake-row";
import { markMissingFields } from "./mark-missing-fields";
import { unmarkChangedRow } from "./unmark-changed-row";

const need = { "data-pub-need": "1" };
const empty = (key: string, attrs = need, options = {}) =>
  fakeRow(key, "SHORT_TEXT", [fakeControl({ name: "answer:" + key })], attrs, options);

describe("review 2 fixes", () => {
  it("a required ID number the draft holds, drawn required and blank, does not hold Continue; without a stored ID it does", () => {
    const blank = { valid: false, valueMissing: true };
    const kept = fakeRow("nric", "SHORT_TEXT", [fakeControl({ name: "answer:nric", validity: blank })], { ...need, "data-pub-kept": "1" });
    const none = fakeRow("nric2", "SHORT_TEXT", [fakeControl({ name: "answer:nric2", validity: blank })], need);
    expect(markMissingFields(fakeForm([kept])).count).toBe(0);
    expect(markMissingFields(fakeForm([none])).count).toBe(1);
    const wrong = fakeRow("nric3", "SHORT_TEXT", [fakeControl({ name: "answer:nric3", value: "x", validity: { valid: false, valueMissing: false }, validationMessage: "Too short." })], { ...need, "data-pub-kept": "1" });
    expect(markMissingFields(fakeForm([wrong])).count).toBe(1);
  });

  it("a message only the server gave stays when another question holds the page, and is not counted", () => {
    const served = fakeRow("uen", "SHORT_TEXT", [fakeControl({ name: "answer:uen", value: "1" })], need, { error: "Not a valid UEN." });
    const result = markMissingFields(fakeForm([served, empty("other")]));
    expect(result.count).toBe(1);
    expect(served.line).toMatchObject({ textContent: "Not a valid UEN.", hidden: false });
  });

  it("a marked question inside a hidden group is not counted", () => {
    const shown = empty("a");
    shown.attrs["data-pub-marked"] = "1";
    const gone = empty("b", need, { hiddenGroup: true });
    gone.attrs["data-pub-marked"] = "1";
    expect(unmarkChangedRow(fakeForm([shown, gone]), null)).toBe(1);
  });
});
