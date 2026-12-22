/* eslint-disable react-hooks/rules-of-hooks -- the hook is called as a plain function over mocked state slots */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FieldSetup } from "./field-setup";
import { useFieldSetup } from "./use-field-setup";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));

const ORIGINAL = {
  hint: "ZZ UX TEST hint",
  placeholder: "",
  helpTooltip: { enabled: false, mode: "hover", text: "" },
  hideLabel: false,
  readOnly: false,
  showOnSummary: false, nameCheckRequired: true,
  key: "zz_ux_test",
  type: "SHORT_TEXT",
  defaultValue: "",
  info: {
    inputType: null,
    body: "",
    url: "",
    caption: "",
    showInPdf: false,
    inlineCard: false,
    bare: false,
    stopsProgress: false,
    tint: null,
    faq: { defaultState: "collapsed", search: true, mainToggle: false, mainExpanded: false, items: [] },
  },
} as FieldSetup;

// One render of the component: the slots are reset first, as a re-render would find them.
function render() {
  slots.next = 0;
  return useFieldSetup(ORIGINAL);
}

describe("useFieldSetup", () => {
  beforeEach(() => {
    slots.values.length = 0;
  });

  it("reports the diff as JSON after an update", () => {
    render().update({ hint: "ZZ UX TEST new hint" });
    expect(JSON.parse(render().patchJson)).toEqual({ subtext: "ZZ UX TEST new hint" });
    expect(render().value.hint).toBe("ZZ UX TEST new hint");
  });

  it("reports an empty patch while nothing has changed", () => {
    expect(render().patchJson).toBe("");
  });

  it("returns to an empty patch when an edit is reverted", () => {
    render().update({ hint: "ZZ UX TEST changed" });
    render().update({ hint: ORIGINAL.hint });
    expect(render().patchJson).toBe("");
  });
});
