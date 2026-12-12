import type { ReactElement, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SignatureCanvas } from "./SignatureCanvas";

// The pad is called as a function with React's hooks replaced, so its effects and buttons run without a browser.
const hooks = vi.hoisted(() => ({ effects: [] as (() => unknown)[], sets: [] as unknown[] }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useId: () => "heading",
  useRef: (initial: unknown) => ({ current: initial }),
  useState: (initial: unknown) => [initial, (next: unknown) => hooks.sets.push(next)],
  useEffect: (effect: () => unknown) => void hooks.effects.push(effect),
}));

// No browser fonts here: typed text is not rendered into a picture.
vi.mock("@/app/(staff)/profile/signature/_lib/signature-font-loaded", () => ({ signatureFontLoaded: async () => false }));

type Element = ReactElement<Record<string, unknown>>;

beforeEach(() => {
  hooks.effects.length = 0;
  hooks.sets.length = 0;
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("Image", class {});
});
afterEach(() => vi.unstubAllGlobals());

describe("SignatureCanvas", () => {
  // Every element of the returned tree, in order.
  function all(node: ReactNode): Element[] {
    if (Array.isArray(node)) return node.flatMap(all);
    if (!node || typeof node !== "object" || !("props" in node)) return [];
    const element = node as Element;
    return [element, ...all(element.props.children as ReactNode)];
  }
  const hiddenName = (tree: ReactNode) => all(tree).find((e) => e.props.type === "hidden" && e.type === "input")?.props.name;

  it.each(["signature", "initials"] as const)("posts the %s pad's image under its own name", (kind) => {
    expect(hiddenName(SignatureCanvas({ kind }))).toBe(kind);
  });

  it.each([
    ["signature", "initials"],
    ["initials", "signature"],
  ] as const)("puts back only its own image: the %s pad ignores the %s one", (own, other) => {
    SignatureCanvas({ kind: own });
    hooks.effects.forEach((effect) => effect());
    const restore = (name: string) => window.dispatchEvent(new CustomEvent("oak-sign-restore", { detail: { name, url: "data:image/png;base64," + name } }));
    restore(other);
    expect(hooks.sets).toEqual([]);
    restore(own);
    expect(hooks.sets).toEqual(["data:image/png;base64," + own]);
  });

  it("starts the typed initials from the suggestion", () => {
    const tree = SignatureCanvas({ kind: "initials", suggestion: "MLT" });
    const type = all(tree).find((e) => e.type === "button" && e.props.children === "Type")!;
    (type.props.onClick as () => void)();
    expect(hooks.sets).toContain("MLT");
  });
});
