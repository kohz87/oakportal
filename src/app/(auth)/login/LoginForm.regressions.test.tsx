import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// Regression: an email typed or autofilled before the page finished loading is in the box but not in state. The first render after loading
// emptied it, and sign-in said "Enter your email address." The fix reads the box on mount and puts its value into state, once, without
// overwriting what state already holds. Here the effect runs at once, the page is a stub with a typed value, and state is a spy.
const setters: Array<(current: string) => string> = [];
let typedInBox = "";
vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    useActionState: () => [{}, () => undefined, false],
    useEffect: (effect: () => void) => effect(),
    useState: (first: unknown) => [first, typeof first === "string" ? (setter: (current: string) => string) => void setters.push(setter) : () => undefined],
  };
});
vi.mock("./actions/sign-in-action", () => ({ signInAction: () => undefined }));
vi.mock("next/link", () => ({ default: ({ children }: { children: unknown }) => children }));
vi.stubGlobal("document", { getElementById: (id: string) => (id === "email" ? { value: typedInBox } : null) });

import { LoginForm } from "./LoginForm";

describe("LoginForm email typed before the page finished loading", () => {
  it("takes the value already in the box into state, but only when state is still empty", () => {
    setters.length = 0;
    typedInBox = "mei@kopilane.sg";
    renderToStaticMarkup(<LoginForm next="/" />);
    expect(setters).toHaveLength(1);
    expect(setters[0]!("")).toBe("mei@kopilane.sg");
    expect(setters[0]!("already@kopilane.sg")).toBe("already@kopilane.sg");
  });
  it("leaves state alone when the box is empty", () => {
    setters.length = 0;
    typedInBox = "";
    renderToStaticMarkup(<LoginForm next="/" />);
    expect(setters).toHaveLength(0);
  });
});
