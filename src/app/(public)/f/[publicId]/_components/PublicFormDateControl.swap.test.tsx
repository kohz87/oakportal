import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
  };
});

import { DateInput } from "@/components/ui/DateInput";
import { PublicFormDateControl } from "./PublicFormDateControl";

const today = "2026-12-20";
const field = (rules: Record<string, unknown>, isRequired = false): PublicFormField => ({
  id: "f1", key: "visit", type: "SHORT_TEXT", label: "Visit", helpText: null, placeholder: null, isRequired, hideLabel: false,
  isReadOnly: false, isIdNumber: false, condition: null, options: [], inputType: "date", validation: readFieldValidation(rules),
});

describe("PublicFormDateControl once script runs", () => {
  let answers: Record<string, string> = {};
  const formListeners: Record<string, () => void> = {};
  const hiddenEvents: string[] = [];
  const render = (f = field({})) => {
    state.on = true;
    state.slots.next = 0;
    return PublicFormDateControl({ field: f, value: "2026-12-25", id: "pf-visit", aria: {}, today });
  };
  // The first call is the server draw with the mount effects run; the next is the draw after the swap.
  const mounted = (f = field({})) => {
    render(f);
    return render(f);
  };
  const nativeBox = (over: object = {}) => ({ value: "2026-12-31", validity: { badInput: false }, addEventListener: vi.fn(), removeEventListener: vi.fn(), ...over });
  const house = (tree: ReturnType<typeof render>) => findElement<{ name: string; defaultValue: string; min?: string; max?: string; onInput: () => void; onChange: () => void; onFocus: () => void }>(tree, DateInput)!.props;

  beforeEach(() => {
    state.slots.values.length = 0;
    answers = {};
    hiddenEvents.length = 0;
    vi.useFakeTimers();
    const form = {
      elements: { namedItem: (name: string) => (name in answers ? { value: answers[name] } : null) },
      addEventListener: (type: string, listener: () => void) => void (formListeners[type] = listener),
      removeEventListener: () => {},
    };
    const hidden = { dispatchEvent: (event: Event) => void hiddenEvents.push(event.type) };
    vi.stubGlobal("document", {
      activeElement: null,
      getElementById: () => ({ form, focus: () => {}, closest: () => ({ querySelector: () => hidden }) }),
    });
  });
  afterEach(() => {
    state.on = false;
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("swaps the native box for the app's date box, which posts the same name", () => {
    const tree = mounted(field({}, true));
    expect(findElements(tree, (el) => el.props.type === "date")).toHaveLength(0);
    expect(house(tree).name).toBe("answer:visit");
    expect(findElement<{ required: boolean }>(tree, DateInput)!.props.required).toBe(true);
  });

  it("keeps what was entered in the native box, not the saved value", () => {
    state.slots.values[0] = { current: nativeBox({ value: "2026-12-31" }) };
    expect(house(mounted()).defaultValue).toBe("2026-12-31");
  });

  it("keeps the browser's box while a date is half typed, and swaps once the person leaves it with the date complete", () => {
    const box = nativeBox({ value: "", validity: { badInput: true } });
    state.slots.values[0] = { current: box };
    expect(findElements(mounted(), (el) => el.props.type === "date")).toHaveLength(1);
    const leave = box.addEventListener.mock.calls[0]![1] as () => void;
    leave();
    expect(findElements(render(), (el) => el.props.type === "date")).toHaveLength(1);
    box.validity.badInput = false;
    box.value = "2026-12-31";
    leave();
    expect(house(render()).defaultValue).toBe("2026-12-31");
  });

  it("offers Today for a visit but not for a date of birth or an expiry", () => {
    const offered = (label: string, key = "when") => findElement<{ todayShortcut: boolean }>(mounted({ ...field({}), label, key }), DateInput)!.props.todayShortcut;
    expect(offered("Date of visit")).toBe(true);
    expect(offered("Date of birth")).toBe(false);
    expect(offered("When?", "passport_expiry")).toBe(false);
  });

  it("moves a limit of today to the new day at the press, on a page left open past midnight, and never back", () => {
    const rules = field({ minDate: "today", maxDate: "today" });
    for (const told of ["onChange", "onInput", "onFocus"] as const) {
      state.slots.values.length = 0;
      vi.setSystemTime(new Date("2026-12-20T15:59:00Z"));
      mounted(rules);
      house(render(rules))[told]();
      expect(house(render(rules)), told).toMatchObject({ min: today, max: today });
      vi.setSystemTime(new Date("2026-12-20T16:01:00Z"));
      house(render(rules))[told]();
      expect(house(render(rules)), told).toMatchObject({ min: "2026-12-21", max: "2026-12-21" });
      vi.setSystemTime(new Date("2026-12-19T04:00:00Z"));
      house(render(rules))[told]();
      expect(house(render(rules)), told).toMatchObject({ max: "2026-12-21" });
    }
  });

  it("moves a limit of today together with one that follows another question", () => {
    const rules = field({ maxDate: "today", minDateFieldKey: "start" });
    answers = { "answer:start": "2026-12-01" };
    vi.setSystemTime(new Date("2026-12-20T16:01:00Z"));
    mounted(rules);
    house(render(rules)).onChange();
    render(rules);
    expect(house(render(rules))).toMatchObject({ min: "2026-12-01", max: "2026-12-21" });
  });

  it("shows today and cannot change it when always today is set", () => {
    const props = findElement<{ defaultValue: string; readOnly: boolean }>(mounted(field({ alwaysDefaultToday: true })), DateInput)!.props;
    expect(props).toMatchObject({ defaultValue: today, readOnly: true });
  });

  it("follows the other date box as it changes, without a bound on the first draw", () => {
    const rules = { minDateFieldKey: "start", minDateOffsetDays: 2 };
    answers = { "answer:start": "2026-12-25" };
    mounted(field(rules));
    expect(house(render(field(rules))).min).toBe("2026-12-27");
    answers = { "answer:start": "2027-01-10" };
    formListeners["input"]!();
    expect(house(render(field(rules))).min).toBe("2027-01-12");
  });

  it("tells the form's rules after the box has redrawn, so they never read the answer before", () => {
    house(mounted()).onInput();
    expect(hiddenEvents).toEqual([]);
    vi.runAllTimers();
    expect(hiddenEvents).toEqual(["input", "change"]);
  });

  it("starts the app's box with a refused date's text, which the browser's box could not show", () => {
    state.slots.values[0] = { current: nativeBox({ value: "" }) };
    state.on = true;
    state.slots.next = 0;
    PublicFormDateControl({ field: field({}), value: "32 Dec 2026", id: "pf-visit", aria: {}, today });
    state.slots.next = 0;
    const tree = PublicFormDateControl({ field: field({}), value: "32 Dec 2026", id: "pf-visit", aria: {}, today });
    expect(house(tree).defaultValue).toBe("32 Dec 2026");
  });
});
