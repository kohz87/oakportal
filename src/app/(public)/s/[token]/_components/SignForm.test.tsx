import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SignForm } from "./SignForm";

// The form is called as a function with React's hooks replaced; its fields are plain stand-ins for the page's inputs.
const hooks = vi.hoisted(() => ({ effects: [] as (() => unknown)[], sets: [] as unknown[], form: null as unknown }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useRef: () => ({ current: hooks.form }),
  useState: (initial: unknown) => [initial, (next: unknown) => hooks.sets.push(next)],
  useEffect: (effect: () => unknown) => void hooks.effects.push(effect),
}));

const Input = class {
  type = "hidden";
  dispatchEvent = () => true;
  constructor(
    public name: string,
    public value: string,
  ) {}
};
let inputs: InstanceType<typeof Input>[] = [];
const stored = new Map<string, string>();

beforeEach(() => {
  hooks.effects.length = 0;
  hooks.sets.length = 0;
  stored.clear();
  hooks.form = { elements: Object.assign(() => undefined, { namedItem: (name: string) => inputs.find((i) => i.name === name) ?? null, [Symbol.iterator]: () => inputs[Symbol.iterator]() }) };
  vi.stubGlobal("HTMLInputElement", Input);
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("sessionStorage", { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) });
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("SignForm", () => {
  // Presses Sign on a form holding these two images; true when the post was stopped.
  function press(signature: string, initials: string): boolean {
    inputs = [new Input("signature", signature), new Input("initials", initials)];
    const form = SignForm({ token: "made-up", needsSignature: true, needsInitials: true, children: null }) as ReactElement<{ onSubmit: (event: unknown) => void }>;
    const preventDefault = vi.fn();
    form.props.onSubmit({ preventDefault, currentTarget: hooks.form });
    return preventDefault.mock.calls.length > 0;
  }

  it("stops the post while the initials are empty, and says so", () => {
    expect(press("sig", "")).toBe(true);
    expect(hooks.sets).toContain("Draw or type your initials before you press Sign.");
    expect(press("sig", "ini")).toBe(false);
  });

  it("keeps both images when it posts, and puts each back to its own pad", () => {
    press("sig", "ini");
    hooks.effects.length = 0;
    const restored: unknown[] = [];
    window.addEventListener("oak-sign-restore", (event) => restored.push((event as CustomEvent).detail));
    SignForm({ token: "made-up", needsSignature: true, needsInitials: true, children: null });
    hooks.effects[0]!();
    expect(restored).toEqual([
      { name: "signature", url: "sig" },
      { name: "initials", url: "ini" },
    ]);
  });
});
