import fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dateInputLeave } from "@/components/ui/date-input-leave";
import { dateInputWire } from "@/components/ui/date-input-wire";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { findElement } from "../../../../../../tests/helpers/find-element";
import { findElements } from "../../../../../../tests/helpers/find-elements";

const state = vi.hoisted(() => ({ on: false, slots: { values: [] as unknown[], next: 0 } }));
vi.mock("react", async (original) => {
  const real = await original<typeof import("react")>();
  const fake = (await import("../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(real, state.slots);
  return {
    ...real,
    useState: (initial: unknown) => (state.on ? fake.useState(initial) : real.useState(initial as never)),
    useRef: (initial: unknown) => (state.on ? fake.useRef(initial) : real.useRef(initial as never)),
    useEffect: (effect: () => void, deps?: unknown[]) => (state.on ? fake.useEffect(effect, deps) : real.useEffect(effect, deps)),
    useCallback: (callback: () => void, deps: unknown[]) => (state.on ? callback : real.useCallback(callback, deps)),
    useId: () => (state.on ? "cal" : real.useId()),
    useContext: (context: never) => (state.on ? null : real.useContext(context)),
  };
});

import { DateInput, type DateInputProps } from "@/components/ui/DateInput";
import { PublicFormDateControl } from "./PublicFormDateControl";

const field: PublicFormField = {
  id: "f1", key: "visit", type: "SHORT_TEXT", label: "Visit", helpText: null, placeholder: null, isRequired: true, hideLabel: false,
  isReadOnly: false, isIdNumber: false, condition: null, options: [], inputType: "date", validation: readFieldValidation({}),
};

interface BoxProps {
  value: string;
  onInput?: (event: unknown) => void;
  onChange: (event: unknown) => void;
  onKeyDown: (event: unknown) => void;
  onBlur: (event: unknown) => void;
}

// The page's date box, driven as a person drives it: the control, then the app's box inside it. heard lists the posted value the form
// read each time it was told of a change.
function dateBox() {
  state.slots.values.length = 0;
  const heard: string[] = [];
  let posted = "";
  const draw = () => {
    state.on = true;
    state.slots.next = 0;
    const control = PublicFormDateControl({ field, value: "", id: "pf-visit", aria: {}, today: "2026-12-20" });
    const house = findElement<DateInputProps>(control, DateInput);
    if (!house) return null;
    const tree = DateInput(house.props);
    posted = findElements(tree, (element) => element.props.type === "hidden")[0]!.props.value as string;
    return findElements(tree, (element) => element.type === "input" && element.props.type === "text")[0]!.props as unknown as BoxProps;
  };
  draw();
  const box = () => draw()!;
  const hidden = { dispatchEvent: (event: Event) => void (event.type === "input" && heard.push(posted)) };
  vi.stubGlobal("document", { activeElement: null, getElementById: () => ({ closest: () => ({ querySelector: () => hidden }) }) });
  const settle = () => {
    draw();
    vi.runAllTimers();
  };
  return {
    heard,
    posted: () => (draw(), posted),
    type: (text: string) => {
      const event = { target: { value: text }, currentTarget: { value: text } };
      const props = box();
      // The browser's own input event reaches the form first, while the hidden field still holds the value from before.
      heard.push(posted);
      props.onInput?.(event);
      props.onChange(event);
      settle();
    },
    enter: () => {
      box().onKeyDown({ key: "Enter", altKey: false, defaultPrevented: false, preventDefault: () => {} });
      settle();
    },
    leave: () => {
      box().onBlur({ relatedTarget: null });
      settle();
    },
  };
}

describe("PublicFormDateControl while the person types", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    state.on = false;
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("says nothing on Enter or leaving for an unreadable date, so a mark that Enter just made stays", () => {
    const box = dateBox();
    box.type("32 Dec");
    const before = box.heard.length;
    box.enter();
    box.leave();
    expect(box.heard).toHaveLength(before);
  });

  it("tells the form again when part of a date is deleted and the same date typed back", () => {
    const box = dateBox();
    box.type("1 Dec 2026");
    box.type("1 Dec");
    box.type("1 Dec 2026");
    expect(box.heard.at(-1)).toBe("2026-12-01");
  });

  it("property: the form has always heard the posted value, and Enter or leaving adds nothing", () => {
    const text = fc.oneof(fc.constantFrom("", " ", "1 Dec 2026", "1/12/26", "28sep25", "1 Dec", "32 Dec", "01/12/2026"), fc.string({ maxLength: 12 }));
    fc.assert(
      fc.property(fc.array(text, { minLength: 1, maxLength: 6 }), (texts) => {
        const box = dateBox();
        for (const next of texts) {
          box.type(next);
          expect(box.heard.at(-1)).toBe(box.posted());
        }
        const before = box.heard.length;
        box.enter();
        box.leave();
        expect(box.heard).toHaveLength(before);
      }),
    );
  });

  it("property: leaving the box only rewrites the text, never the value it posts", () => {
    fc.assert(
      fc.property(fc.oneof(fc.string(), fc.date({ min: new Date("1990-01-01"), max: new Date("2040-12-31"), noInvalidDate: true }).map((d) => d.toISOString().slice(0, 10))), (typed) => {
        expect(dateInputWire(dateInputLeave(typed).text)).toBe(dateInputWire(typed));
      }),
    );
  });
});
