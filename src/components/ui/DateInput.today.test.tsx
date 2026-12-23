import fc from "fast-check";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../tests/helpers/find-elements";

// There is no DOM here, so the box is drawn with stand-in hooks and its Today button and calendar are pressed by calling their handlers.
const state = vi.hoisted(() => ({ on: false, slots: { values: [] as unknown[], next: 0 } }));
vi.mock("react", async (original) => {
  const real = await original<typeof import("react")>();
  const fake = (await import("../../../tests/helpers/mock-react-hooks")).mockReactHooks(real, state.slots);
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

import { DateCalendar, type DateCalendarProps } from "./DateCalendar";
import { DateInput, type DateInputProps } from "./DateInput";
import { DateInputToday, type DateInputTodayProps } from "./DateInputToday";
import { DateRangeFields } from "./DateRangeFields";
import { DateTimeInput } from "./DateTimeInput";
import { Field } from "./Field";
import { WarnedDateInput } from "./WarnedDateInput";

const TODAY = "2026-12-23";

// The box as a person uses it: what the parent hears, and what the form would post.
function box(props: DateInputProps) {
  state.slots.values.length = 0;
  const heard: string[] = [];
  const draw = () => {
    state.on = true;
    state.slots.next = 0;
    const tree = DateInput({ name: "d", ...props, onChange: (event) => heard.push(event.target.value) });
    state.on = false;
    return tree;
  };
  const one = <P,>(type: unknown) => findElements(draw(), (element) => element.type === type)[0]?.props as P | undefined;
  const text = () => findElements(draw(), (element) => element.props.type === "text")[0]!.props as unknown as { value: string; onClick: (e: unknown) => void; onChange: (e: unknown) => void; onKeyDown: (e: unknown) => void; onBlur: (e: unknown) => void };
  return {
    heard,
    today: () => one<DateInputTodayProps>(DateInputToday),
    calendar: () => one<DateCalendarProps>(DateCalendar),
    open: () => text().onClick({ defaultPrevented: false }),
    type: (value: string) => text().onChange({ target: { value } }),
    leave: () => text().onBlur({ relatedTarget: null }),
    enter: () => text().onKeyDown({ key: "Enter", altKey: false, defaultPrevented: false, preventDefault: () => {} }),
    holds: () => ({ text: text().value, posted: findElements(draw(), (element) => element.props.type === "hidden")[0]!.props.value, heard: [...heard], open: one(DateCalendar) !== undefined }),
  };
}

describe("the date box's Today button", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // 00:30 on 23 December in Singapore, still the 22nd in UTC.
    vi.setSystemTime(new Date("2026-12-22T16:30:00Z"));
    vi.stubGlobal("document", new EventTarget());
  });
  afterEach(() => {
    state.on = false;
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("fills in Singapore's today without opening the calendar, then goes away", () => {
    const held = box({});
    held.today()!.onPress();
    expect(held.holds()).toEqual({ text: "23 Dec 2026", posted: TODAY, heard: [TODAY], open: false });
    expect(held.today()).toBeUndefined();
  });

  it("fills in the day of the press when the page was left open past midnight", () => {
    const held = box({});
    const { onPress } = held.today()!;
    vi.setSystemTime(new Date("2026-12-23T16:30:00Z"));
    onPress();
    expect(held.holds().posted).toBe("2026-12-24");
  });

  it("reads a typed today, or t, on Enter", () => {
    for (const word of ["today", "Today", "t", " T "]) {
      const held = box({});
      held.type(word);
      expect(held.holds().posted, word).toBe(TODAY);
      held.enter();
      expect(held.holds(), word).toEqual({ text: "23 Dec 2026", posted: TODAY, heard: [TODAY], open: false });
    }
  });

  it("leaves a stored word today as it is until the person changes the box", () => {
    for (const word of ["today", "Today", "t"]) {
      const held = box({ defaultValue: word });
      held.enter();
      held.leave();
      expect(held.holds(), word).toEqual({ text: word, posted: word, heard: [], open: false });
      held.type("1 Dec 2026");
      expect(held.holds().posted).toBe("2026-12-01");
    }
    const controlled = box({ value: "today" });
    controlled.leave();
    expect(controlled.holds()).toMatchObject({ posted: "today", heard: [] });
  });

  it("property: is there exactly when the calendar's Today can be pressed and the box holds another day, and does the same", () => {
    const day = fc.option(fc.integer({ min: 1, max: 31 }).map((n) => "2026-12-" + String(n).padStart(2, "0")), { nil: undefined });
    fc.assert(
      fc.property(day, day, day, (defaultValue, min, max) => {
        // One box at a time: they share the stand-in hooks.
        const picked = box({ defaultValue, min, max });
        const offered = picked.today() !== undefined;
        picked.open();
        const calendar = picked.calendar()!;
        const live = !/<button[^>]*class="cal-today"[^>]*disabled/.test(renderToStaticMarkup(<DateCalendar {...calendar} />));
        expect(offered).toBe(live && defaultValue !== TODAY);
        if (!offered) return;
        calendar.onPick(calendar.today);
        const byCalendar = picked.holds();
        const pressed = box({ defaultValue, min, max });
        pressed.today()!.onPress();
        expect(pressed.holds()).toEqual(byCalendar);
      }),
    );
  });
});

describe("where the Today button is", () => {
  const has = (node: React.ReactElement) => renderToStaticMarkup(node).includes("date-input-today");
  it("is a button of its own, before the calendar button, named with the field", () => {
    const html = renderToStaticMarkup(<Field label="Due date"><DateInput name="due" /></Field>);
    const [, id, labelled] = /<button type="button" id="([^"]*)" class="date-input-today" aria-labelledby="([^"]*)"/.exec(html)!;
    expect(labelled!.startsWith(id + " ")).toBe(true);
    expect(html).toContain('<span id="' + labelled!.slice(id!.length + 1) + '"');
    expect(html.indexOf("date-input-today")).toBeLessThan(html.indexOf("date-input-btn"));
    expect(html).not.toContain("tabindex");
    expect(renderToStaticMarkup(<DateInput aria-label="Date" />)).toContain('aria-label="Today, Date"');
  });
  it("is in the date and time field and in both boxes of a range, each with its own name", () => {
    expect(has(<DateTimeInput name="at" />)).toBe(true);
    expect(has(<DateTimeInput name="at" todayShortcut={false} />)).toBe(false);
    const range = renderToStaticMarkup(<DateRangeFields fromName="from" toName="to" fromLabel="From" toLabel="To" />);
    const names = [...range.matchAll(/date-input-today" aria-labelledby="\S+ ([^"]+)"/g)].map((match) => new RegExp('id="' + match[1] + '">([^<]*)<').exec(range)?.[1]);
    expect(names).toEqual(["From", "To"]);
  });
  it("is not in a read-only or disabled box, one with the shortcut off, or a date that belongs in the past", () => {
    expect(has(<DateInput readOnly />)).toBe(false);
    expect(has(<DateInput disabled />)).toBe(false);
    expect(has(<DateInput todayShortcut={false} />)).toBe(false);
    expect(has(<WarnedDateInput inPast />)).toBe(false);
    expect(has(<WarnedDateInput />)).toBe(true);
  });
});
