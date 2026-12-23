import { beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui";
import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import { findElements } from "../../../../../../tests/helpers/find-elements";
import { recordRows } from "../_lib/record-rows";
import { FieldInput } from "./FieldInput";
import { RecordCompany } from "./RecordCompany";
import { RecordFieldRow } from "./RecordFieldRow";

// The row's place on the page: which control was looked for and given the focus.
const page = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[], focused: [] as string[] }));
vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../../tests/helpers/stub-react-hooks");
  const place = { current: { querySelector: (what: string) => ({ focus: () => page.focused.push(what) }) } };
  return { ...stubReactHooks(await original<typeof import("react")>(), page), useRef: () => place };
});

const ADDRESS = "company.registeredAddress";
const onChange = vi.fn();
const show = (typed?: string, record = [{ key: ADDRESS, value: "1 ZZ Road" }]) => {
  const own: CompanyAnswers[string] = typed === undefined ? {} : { [ADDRESS]: { text: typed } };
  const render = () => {
    page.next = 0;
    return RecordFieldRow({ row: recordRows(record, own, { read: true })[0]!, companyName: "ZZ Kopi", several: false, name: "record", onChange });
  };
  render();
  // Again, for what an effect of the first changed.
  const tree = render();
  const button = findElements(tree, (element) => element.type === Button)[0]!.props;
  return { box: findElements(tree, (element) => element.type === FieldInput)[0]?.props, press: button.onClick as (event: object) => void, label: button["aria-label"] as string };
};
// The button that was pressed, on the page: what is looked for around it.
const pressed = { currentTarget: { closest: (around: string) => ({ querySelector: (what: string) => ({ focus: () => page.focused.push(around + " " + what) }) }) } };

describe("RecordFieldRow", () => {
  beforeEach(() => {
    Object.assign(page, { slots: [], next: 0, focused: [] });
    onChange.mockReset();
  });

  it("opening the box changes nothing; typing does, and typing the record's own value again undoes it", () => {
    show().press(pressed);
    expect(onChange).not.toHaveBeenCalled();
    const { box } = show();
    expect(box!.value).toBe("1 ZZ Road");
    box!.onChange("1 ZZ Road 2");
    expect(onChange).toHaveBeenLastCalledWith("1 ZZ Road 2");
    show("1 ZZ Road 2").box!.onChange("1 ZZ Road");
    expect(onChange).toHaveBeenLastCalledWith(null);
    // The box stays open, though nothing is changed any more.
    expect(show().box!.value).toBe("1 ZZ Road");
    show().box!.onChange("");
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(show().box!.value).toBe("");
  });

  it("takes the focus to the box after Change, and back to Change after Use the record's", () => {
    show().press(pressed);
    show();
    expect(page.focused).toEqual(["input:not([type=hidden]),textarea"]);
    show("2 ZZ Quay").press(pressed);
    expect(onChange).toHaveBeenLastCalledWith(null);
    const { label, box } = show();
    expect([label, box]).toEqual(["Change Registered address for ZZ Kopi", undefined]);
    expect(page.focused.slice(1)).toEqual(["button"]);
  });

  it("gives the focus to the company's line when the row goes away with its change", () => {
    show("2 ZZ Quay", []).press(pressed);
    expect(page.focused[0]).toBe("section,details h3,summary");
  });

  it("gives the focus to Pick people when a list is the record's again", () => {
    const onUseList = vi.fn();
    const tree = RecordCompany({ company: { id: "a", name: "ZZ Kopi", uen: "1" }, rows: [], lists: [{ companyId: "a", tag: "repeat.directors", label: "Directors", names: ["ZZ Tan"], changed: true }], personBlanks: [], waiting: null, only: true, onChange, onUseList });
    findElements(tree, (element) => element.type === Button)[0]!.props.onClick(pressed);
    expect(onUseList).toHaveBeenCalledWith("repeat.directors");
    expect(page.focused).toEqual([".li a"]);
  });
});
