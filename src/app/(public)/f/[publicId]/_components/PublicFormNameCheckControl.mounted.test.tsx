import type { ReactElement, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PublicFormField } from "@/server/forms/public/public-form-view";

// The control after the page has loaded. There is no browser here, so React's three hooks are stood in by a few lines that keep
// state between calls and run an effect when its inputs change; the component is called and its element tree read.
const hooks = vi.hoisted(() => ({ cells: [] as unknown[], at: 0, effects: [] as (() => void)[], ask: vi.fn() }));
vi.mock("react", async (load) => ({
  ...(await load<typeof import("react")>()),
  useState: (start: unknown) => {
    const at = hooks.at++;
    if (!(at in hooks.cells)) hooks.cells[at] = typeof start === "function" ? (start as () => unknown)() : start;
    return [hooks.cells[at], (next: unknown) => (hooks.cells[at] = typeof next === "function" ? (next as (old: unknown) => unknown)(hooks.cells[at]) : next)];
  },
  useRef: (start: unknown) => {
    const at = hooks.at++;
    hooks.cells[at] ??= { current: start };
    return hooks.cells[at];
  },
  useEffect: (run: () => void, deps: unknown[]) => {
    const at = hooks.at++;
    const before = hooks.cells[at] as unknown[] | undefined;
    if (!before || deps.some((dep, i) => dep !== before[i])) hooks.effects.push(run);
    hooks.cells[at] = deps;
  },
}));
vi.mock("./request-name-check", () => ({ requestNameCheck: hooks.ask }));

import { PublicFormNameCheckControl, type PublicFormNameCheckControlProps } from "./PublicFormNameCheckControl";
import { PublicFormNameCheckMarks } from "./PublicFormNameCheckMarks";

type Props = Record<string, unknown> & { children?: ReactNode };

describe("PublicFormNameCheckControl once the page has loaded", () => {
  const find = (node: unknown, type: unknown): Props | null => {
    if (Array.isArray(node)) return node.map((child) => find(child, type)).find(Boolean) ?? null;
    if (!node || typeof node !== "object") return null;
    const element = node as ReactElement<Props>;
    return element.type === type ? element.props : find(element.props?.children, type);
  };

  const draw = (props: PublicFormNameCheckControlProps) => {
    const once = () => {
      hooks.at = 0;
      const tree = PublicFormNameCheckControl(props);
      hooks.effects.splice(0).forEach((run) => run());
      return tree;
    };
    once();
    return once();
  };

  const field = (validation: unknown = {}) => ({ id: "f1", key: "company", type: "COMPANY_NAME_CHECK", isReadOnly: false, isRequired: true, validation }) as unknown as PublicFormField;
  const props = (over: Partial<PublicFormNameCheckControlProps> = {}): PublicFormNameCheckControlProps => ({ field: field(), value: "ZZ  UX TEST", id: "x", aria: {}, checkUrl: "/f/x/name-check", ...over });
  const answer = { name: "ZZ UX TEST", available: true, assessment: "AVAILABLE", checkedAt: "2026-12-22T00:00:00.000Z", dataAsOf: null, records: [], reasonCodes: [] };

  const stored = new Map<string, string>();
  beforeEach(() => {
    hooks.cells.length = 0;
    hooks.ask.mockReset().mockResolvedValue({ ...answer, proof: "123.abc" });
    stored.clear();
    vi.stubGlobal("document", { getElementById: () => null });
    vi.stubGlobal("HTMLInputElement", class {});
    vi.stubGlobal("sessionStorage", { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, value: string) => stored.set(key, value) });
  });

  it("adds the mark when the check is required, and not when advisory or in the staff preview", () => {
    expect(find(draw(props()), PublicFormNameCheckMarks)).toMatchObject({ fieldKey: "company", seen: "", proof: "" });
    hooks.cells.length = 0;
    expect(find(draw(props({ field: field({ nameCheckMode: "advisory" }) })), PublicFormNameCheckMarks)).toBeNull();
    hooks.cells.length = 0;
    expect(find(draw(props({ checkUrl: undefined })), PublicFormNameCheckMarks)).toBeNull();
  });

  it("fills in the seen name and the proof when a check ends, and keeps them for a redrawn page", async () => {
    const button = find(draw(props()), "button") as unknown as { onClick: () => void };
    button.onClick();
    await vi.waitFor(() => expect(stored.size).toBe(1));
    expect(find(draw(props()), PublicFormNameCheckMarks)).toMatchObject({ seen: "ZZ UX TEST", proof: "123.abc" });
    // The page is drawn again (after an upload, say): nothing is left in the component, only in the tab.
    hooks.cells.length = 0;
    expect(find(draw(props()), PublicFormNameCheckMarks)).toMatchObject({ seen: "ZZ UX TEST", proof: "123.abc" });
  });

  it("keeps the button focusable while a check runs, and ignores a second press", async () => {
    hooks.ask.mockReset().mockReturnValue(new Promise(() => {}));
    type Press = { onClick: () => void; disabled?: boolean; "aria-disabled"?: boolean };
    const button = () => find(draw(props()), "button") as unknown as Press;
    button().onClick();
    const busy = button();
    expect(busy.disabled).toBeFalsy();
    expect(busy["aria-disabled"]).toBe(true);
    busy.onClick();
    expect(hooks.ask).toHaveBeenCalledTimes(1);
  });

  it("still switches the button off when there is no name to check", () => {
    const button = find(draw(props({ value: "Z" })), "button");
    expect(button?.disabled).toBe(true);
  });
});
