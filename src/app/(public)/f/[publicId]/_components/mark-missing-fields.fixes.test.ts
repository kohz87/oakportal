import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicChoiceOption as PublicOption } from "@/server/forms/public/to-public-option";
import {
  fakeControl,
  type FakeControl,
} from "../../../../../../tests/helpers/fake-control";
import { fakeForm } from "../../../../../../tests/helpers/fake-form";
import { fakeRow } from "../../../../../../tests/helpers/fake-row";
import { PublicChoiceOption } from "./PublicChoiceOption";
import { markMissingFields } from "./mark-missing-fields";
import { unmarkChangedRow } from "./unmark-changed-row";

const need = { "data-pub-need": "1" };

// The boxes the real PublicChoiceOption draws, read back from its markup (there is no browser here).
const drawn = (
  key: string,
  multiple: boolean,
  over: Partial<PublicOption>[],
): FakeControl[] =>
  over.flatMap((extra, index) => {
    const option = {
      value: "v" + index,
      label: "L" + index,
      defaultSelected: false,
      requiredSelected: false,
      condition: null,
      tooltip: null,
      detailHtml: null,
      other: null,
      children: [],
      ...extra,
    } as unknown as PublicOption;
    const markup = renderToStaticMarkup(
      createElement(PublicChoiceOption, {
        field: { key },
        option,
        index,
        multiple,
        layout: "list",
      }),
    );
    const tag = /<input[^>]*>/.exec(markup)![0];
    const box = fakeControl({
      name: /name="([^"]*)"/.exec(tag)![1],
      type: /type="([^"]*)"/.exec(tag)![1],
      checked: /checked/.test(tag),
      disabled: /disabled/.test(tag),
    });
    return [box];
  });
const choiceRow = (
  key: string,
  controls: FakeControl[],
  attrs: Record<string, string> = need,
) => fakeRow(key, "MULTIPLE_CHOICE", controls, attrs);

describe("choice questions (review finding 1 and 11)", () => {
  it("lets a required question pass when its only box is always ticked (drawn ticked and switched off)", () => {
    const boxes = drawn("dormant_confirm", true, [{ requiredSelected: true }]);
    expect(boxes[0]).toMatchObject({ checked: true, disabled: true });
    expect(
      markMissingFields(fakeForm([choiceRow("dormant_confirm", boxes)])).count,
    ).toBe(0);
  });

  it("counts a locked ticked box toward the minimum", () => {
    const boxes = drawn("roles", true, [{ requiredSelected: true }, {}]);
    boxes[1]!.checked = true;
    const row = choiceRow("roles", boxes, {
      ...need,
      "data-pub-min": "2",
      "data-pub-label": "Roles",
    });
    expect(markMissingFields(fakeForm([row])).count).toBe(0);
    boxes[1]!.checked = false;
    expect(markMissingFields(fakeForm([row])).count).toBe(1);
  });

  it("does not ask when a rule has hidden every choice, but does when choices show and none is ticked", () => {
    const hiddenBoxes = [
      fakeControl({ name: "answer:k", type: "checkbox", closest: () => ({}) }),
    ];
    const shownBoxes = [fakeControl({ name: "answer:k2", type: "checkbox" })];
    expect(
      markMissingFields(fakeForm([choiceRow("k", hiddenBoxes)])).count,
    ).toBe(0);
    expect(
      markMissingFields(fakeForm([choiceRow("k2", shownBoxes)])).count,
    ).toBe(1);
  });

  it("does not count a ticked nested box as an answer", () => {
    const nested = fakeControl({
      name: "answer:k:0:child",
      type: "checkbox",
      checked: true,
    });
    const main = fakeControl({ name: "answer:k", type: "checkbox" });
    expect(
      markMissingFields(fakeForm([choiceRow("k", [main, nested])])).count,
    ).toBe(1);
  });
});

describe("which control takes the mark (review finding 3)", () => {
  it("marks the phone number, not its country code", () => {
    const code = fakeControl({
      name: "answer:phone:code",
      type: "select-one",
      value: "+65",
    });
    const number = fakeControl({ id: "pf-phone", name: "answer:phone" });
    const row = fakeRow("phone", "PHONE", [code, number], need);
    const result = markMissingFields(fakeForm([row]));
    expect(result.first).toBe(number);
    expect(number.attrs["aria-invalid"]).toBe("true");
    expect(code.attrs["aria-invalid"]).toBeUndefined();
    markMissingFields(fakeForm([row]));
    number.value = "91234567";
    markMissingFields(fakeForm([row]));
    expect(number.attrs["aria-invalid"]).toBeUndefined();
  });

  it("marks the search box of a long dropdown and the visible date box, not the hidden copy that posts", () => {
    const hidden = fakeControl({
      name: "answer:ssic",
      type: "select-one",
      attrs: { "aria-hidden": "true" },
    });
    const search = fakeControl({ id: "pf-ssic", name: "" });
    const row = fakeRow("ssic", "DROPDOWN", [hidden, search], need);
    expect(markMissingFields(fakeForm([row])).first).toBe(search);
  });
});

describe("what is not the page's to hold (review finding 10, 8)", () => {
  it("ignores a read-only box the browser never checks", () => {
    const box = fakeControl({
      name: "answer:d",
      value: "x",
      willValidate: false,
      validity: { valid: false, valueMissing: false },
    });
    expect(
      markMissingFields(fakeForm([fakeRow("d", "SHORT_TEXT", [box], need)]))
        .count,
    ).toBe(0);
  });

  it("marks a wrong date but leaves the one message to the date box when it already shows it", () => {
    const box = fakeControl({
      id: "pf-d",
      name: "answer:d",
      value: "1 Jan 1900",
      validity: { valid: false, valueMissing: false },
      validationMessage: "Too early.",
    });
    const row = fakeRow("d", "DATE", [box], need, { ownMessage: true });
    expect(markMissingFields(fakeForm([row])).count).toBe(1);
    expect(row.line.hidden).toBe(true);
    expect(box.attrs["aria-invalid"]).toBe("true");
  });
});

describe("an error the server drew (review finding 7)", () => {
  it("goes when the person changes that question", () => {
    const box = fakeControl({
      id: "pf-a",
      name: "answer:a",
      attrs: { "aria-invalid": "true" },
    });
    const row = fakeRow("a", "SHORT_TEXT", [box], need, {
      error: "Enter a name.",
    });
    unmarkChangedRow(fakeForm([row]), row);
    expect(row.line).toMatchObject({ textContent: "", hidden: true });
    expect(box.attrs["aria-invalid"]).toBeUndefined();
  });
});
