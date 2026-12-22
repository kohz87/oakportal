import { describe, expect, it } from "vitest";
import { fakeControl } from "../../../../../../tests/helpers/fake-control";
import { fakeForm } from "../../../../../../tests/helpers/fake-form";
import { fakeRow } from "../../../../../../tests/helpers/fake-row";
import { ID_NUMBER_MESSAGE } from "@/server/forms/id-number-messages";
import { markMissingFields } from "./mark-missing-fields";
import { unmarkChangedRow } from "./unmark-changed-row";

const need = { "data-pub-need": "1" };
const text = (key: string, value = "") => fakeControl({ name: "answer:" + key, value });
const textRow = (key: string, value = "", attrs: Record<string, string> = need, options = {}) => fakeRow(key, "SHORT_TEXT", [text(key, value)], attrs, options);
const radios = (key: string, ticked: number | null) => [0, 1].map((i) => fakeControl({ name: "answer:" + key, type: "radio", value: "v" + i, checked: ticked === i }));

describe("markMissingFields", () => {
  it("marks all empty required questions at once, each with its own message, and returns the first control", () => {
    const rows = [textRow("name"), textRow("email"), textRow("phone")];
    const result = markMissingFields(fakeForm(rows));
    expect(result.count).toBe(3);
    expect(result.first).toBe(rows[0]!.controls[0]);
    for (const row of rows) {
      expect(row.line).toMatchObject({ textContent: "This question is required.", hidden: false });
      expect(row.controls[0]!.attrs).toMatchObject({ "aria-invalid": "true", "aria-describedby": row.line.id });
    }
  });

  it("leaves a filled question, an optional question and a hidden group alone", () => {
    const rows = [textRow("a", "x"), textRow("b", "", {}), textRow("c", "", need, { hiddenGroup: true })];
    expect(markMissingFields(fakeForm(rows)).count).toBe(0);
    expect(rows[1]!.line.hidden).toBe(true);
  });

  it("marks a required question a rule can switch, which the browser never checks, but not a read-only one", () => {
    expect(markMissingFields(fakeForm([textRow("rule", "", need)])).count).toBe(1);
    expect(markMissingFields(fakeForm([textRow("fixed", "", {})])).count).toBe(0);
  });

  it("catches a required choice list with nothing ticked, and a multiple choice below its minimum", () => {
    const single = fakeRow("pick", "SINGLE_CHOICE", radios("pick", null), need, {});
    single.attrs["role"] = "radiogroup";
    const done = fakeRow("pick2", "SINGLE_CHOICE", radios("pick2", 1), need, {});
    const few = fakeRow("many", "MULTIPLE_CHOICE", [fakeControl({ name: "answer:many", type: "checkbox", checked: true }), fakeControl({ name: "answer:many", type: "checkbox" })], { "data-pub-min": "2", "data-pub-label": "Roles" }, {});
    const result = markMissingFields(fakeForm([single, done, few]));
    expect(result.count).toBe(2);
    expect(single.attrs["aria-invalid"]).toBe("true");
    expect(few.line.textContent).toBe('Choose at least 2 for "Roles".');
    expect(done.line.hidden).toBe(true);
  });

  it("asks for a signature, and takes a drawn one or a kept typed name", () => {
    const empty = fakeRow("sig", "SIGNATURE", [fakeControl({ type: "submit" })], need);
    const drawn = fakeRow("sig2", "SIGNATURE", [fakeControl({ name: "signature-image:sig2", type: "hidden", value: "data:image/png;base64,AA==" })], need);
    const typed = fakeRow("sig3", "SIGNATURE", [fakeControl({ name: "answer:sig3", type: "hidden", value: "Ada" })], need);
    const result = markMissingFields(fakeForm([empty, drawn, typed]));
    expect(result.count).toBe(1);
    expect(empty.line.hidden).toBe(false);
  });

  it("does not ask again for an ID number or a file the draft already holds", () => {
    const id = textRow("nric", "", { ...need, "data-pub-kept": "1" });
    const file = fakeRow("doc", "FILE_UPLOAD", [fakeControl({ name: "file:doc", type: "file", files: { length: 0 } })], { ...need, "data-pub-kept": "1" });
    const missingFile = fakeRow("doc2", "FILE_UPLOAD", [fakeControl({ name: "file:doc2", type: "file", files: { length: 0 } })], need);
    expect(markMissingFields(fakeForm([id, file, missingFile])).count).toBe(1);
  });

  it("uses the browser's own reason for an answer that is filled but wrong, and never holds what the browser let through", () => {
    const bad = fakeRow("email", "SHORT_TEXT", [fakeControl({ name: "answer:email", value: "x", validity: { valid: false, valueMissing: false }, validationMessage: "Enter an email address." })], need);
    const fine = fakeRow("ok", "SHORT_TEXT", [fakeControl({ name: "answer:ok", value: "x", validity: { valid: true, valueMissing: false } })], need);
    expect(markMissingFields(fakeForm([bad, fine])).count).toBe(1);
    expect(bad.line.textContent).toBe("Enter an email address.");
  });

  it("does not ask for a dropdown that waits for a section's entries, but does for another with no choice besides the empty one", () => {
    const waiting = fakeRow("pick", "DROPDOWN", [fakeControl({ name: "answer:pick", options: { length: 1 } })], { ...need, "data-pub-feeds": "1" });
    const fed = fakeRow("fed", "DROPDOWN", [fakeControl({ name: "answer:fed", options: { length: 3 } })], { ...need, "data-pub-feeds": "1" });
    const long = fakeRow("ssic", "DROPDOWN", [fakeControl({ name: "answer:ssic", options: { length: 1 } })], need);
    expect(markMissingFields(fakeForm([waiting, long, fed])).count).toBe(3 - 1);
    expect(waiting.line.hidden).toBe(true);
    expect(long.line.hidden).toBe(false);
  });

  it("takes an old mark off a question that is now right, and reuses the line a refused post filled", () => {
    const row = textRow("name", "", need, { error: "This question is required." });
    expect(markMissingFields(fakeForm([row])).count).toBe(1);
    row.controls[0]!.value = "Ada";
    expect(markMissingFields(fakeForm([row])).count).toBe(0);
    expect(row.line).toMatchObject({ textContent: "", hidden: true });
    expect(row.controls[0]!.attrs["aria-invalid"]).toBeUndefined();
  });
});

describe("a refused ID number left blank", () => {
  it.each(Object.values(ID_NUMBER_MESSAGE))("keeps the reason through every press of Continue: %s", (reason) => {
    const row = textRow("nric", "", need, { error: reason });
    const form = fakeForm([row]);
    for (let press = 0; press < 3; press += 1) {
      expect(markMissingFields(form).count).toBe(1);
      expect(row.line).toMatchObject({ textContent: reason, hidden: false });
      expect(row.controls[0]!.attrs["aria-invalid"]).toBe("true");
    }
    expect(unmarkChangedRow(form, row)).toBe(0);
    expect(markMissingFields(form).count).toBe(1);
    expect(row.line.textContent).toBe("This question is required.");
  });
});

describe("unmarkChangedRow", () => {
  it("takes the mark off the question that changed and says how many are still marked", () => {
    const rows = [textRow("a"), textRow("b")];
    const form = fakeForm(rows);
    markMissingFields(form);
    expect(unmarkChangedRow(form, rows[0]!)).toBe(1);
    expect(rows[0]!.line.hidden).toBe(true);
    expect(rows[1]!.line.hidden).toBe(false);
    expect(unmarkChangedRow(form, rows[1]!)).toBe(0);
  });

  it("ignores a change outside any question", () => {
    expect(unmarkChangedRow(fakeForm([]), null)).toBe(0);
  });
});
