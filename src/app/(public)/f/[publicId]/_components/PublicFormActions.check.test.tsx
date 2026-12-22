import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeControl } from "../../../../../../tests/helpers/fake-control";
import { fakeForm } from "../../../../../../tests/helpers/fake-form";
import { fakeRow } from "../../../../../../tests/helpers/fake-row";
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

import { PublicFormActions } from "./PublicFormActions";

const need = { "data-pub-need": "1" };
const textRow = (key: string, value = "") => fakeRow(key, "SHORT_TEXT", [fakeControl({ name: "answer:" + key, value })], need);

describe("PublicFormActions checks every question at once", () => {
  const listeners: Record<string, (event: Event) => void> = {};
  const rows = [textRow("a"), textRow("b"), textRow("c")];
  const form = Object.assign(fakeForm(rows), {
    noValidate: false,
    addEventListener: (type: string, listener: (event: Event) => void) => void (listeners[type] = listener),
    removeEventListener: () => {},
  });
  const stored: Record<string, string> = {};
  const render = () => {
    state.on = true;
    state.slots.next = 0;
    return PublicFormActions({ formKey: "k", submitUrl: "/s", saveUrl: "/save", stepUrl: "/step", canSave: true, paging: null });
  };
  const submit = (submitter: { formNoValidate: boolean } | null) => {
    const event = { submitter, defaultPrevented: false, preventDefault: () => void (event.defaultPrevented = true) };
    listeners["submit"]!(event as unknown as Event);
    return event;
  };
  const buttons = () => findElements(render(), (el) => el.props.type === "submit" && "disabled" in el.props);

  beforeEach(() => {
    state.slots.values.length = 0;
    state.slots.values[2] = { current: { closest: () => form } };
    form.noValidate = false;
    for (const row of rows) {
      row.controls[0]!.value = "";
      row.line.hidden = true;
      row.removeAttribute("data-pub-marked");
    }
    vi.useFakeTimers();
    vi.stubGlobal("sessionStorage", { setItem: (key: string, value: string) => void (stored[key] = value), getItem: (key: string) => stored[key] ?? null, removeItem: () => {} });
    vi.stubGlobal("window", { addEventListener: () => {}, removeEventListener: () => {} });
    for (const key of Object.keys(stored)) delete stored[key];
    render();
  });
  afterEach(() => {
    state.on = false;
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("switches the browser's own check off once script runs", () => {
    expect(form.noValidate).toBe(true);
  });

  it("holds Continue when questions are empty: marks all three, focuses the first, and does not lock the buttons or note a submit", () => {
    const event = submit({ formNoValidate: false });
    expect(event.defaultPrevented).toBe(true);
    expect(rows.every((row) => row.line.hidden === false)).toBe(true);
    expect(rows[0]!.controls[0]!.focused).toBe(true);
    vi.runAllTimers();
    expect(buttons().every((button) => button.props.disabled === false)).toBe(true);
    expect(stored["pubform-submitted:k"]).toBeUndefined();
    const summary = findElements(render(), (el) => el.props.role === "alert");
    expect(summary[0]!.props.children).toBe("3 questions need your attention.");
  });

  it("lets Save and Back through without checking, as before", () => {
    const event = submit({ formNoValidate: true });
    expect(event.defaultPrevented).toBe(false);
    expect(rows.every((row) => row.line.hidden)).toBe(true);
    expect(stored["pubform-submitted:k"]).toBe("1");
  });

  it("posts once every question is answered, notes the submit and locks the buttons", () => {
    for (const row of rows) row.controls[0]!.value = "x";
    const event = submit({ formNoValidate: false });
    expect(event.defaultPrevented).toBe(false);
    expect(stored["pubform-submitted:k"]).toBe("1");
    vi.runAllTimers();
    expect(buttons().every((button) => button.props.disabled === true)).toBe(true);
  });

  it("checks an Enter press too (the form's hidden first button is the submitter)", () => {
    expect(submit(null).defaultPrevented).toBe(true);
  });

  it("drops the count as each marked question changes", () => {
    submit({ formNoValidate: false });
    rows[0]!.controls[0]!.value = "x";
    listeners["input"]!({ target: rows[0] } as unknown as Event);
    expect(findElements(render(), (el) => el.props.role === "alert")[0]!.props.children).toBe("2 questions need your attention.");
    listeners["input"]!({ target: rows[1] } as unknown as Event);
    listeners["input"]!({ target: rows[2] } as unknown as Event);
    expect(findElements(render(), (el) => el.props.role === "alert")).toHaveLength(0);
  });
});
