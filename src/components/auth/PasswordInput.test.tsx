import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ shown: false, set: undefined as undefined | ((v: boolean | ((c: boolean) => boolean)) => void) }));
vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    useState: () => [state.shown, (value: unknown) => {
      state.shown = typeof value === "function" ? (value as (c: boolean) => boolean)(state.shown) : (value as boolean);
    }],
  };
});

import { PasswordInput } from "./PasswordInput";

type Node = { props: { children?: Node | Node[]; onClick?: () => void; type?: string } };

describe("PasswordInput", () => {
  it("starts as a hidden password with a Show button", () => {
    state.shown = false;
    const html = renderToStaticMarkup(<PasswordInput name="password" autoComplete="current-password" />);
    expect(html).toContain('type="password"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain("Show");
  });
  it("pressing the button shows the password as text and offers Hide, and pressing again hides it", () => {
    state.shown = false;
    const tree = PasswordInput({ name: "password" }) as unknown as Node;
    const button = (tree.props.children as Node[])[1]!;
    button.props.onClick?.();
    expect(state.shown).toBe(true);
    const html = renderToStaticMarkup(<PasswordInput name="password" />);
    expect(html).toContain('type="text"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("Hide");
    button.props.onClick?.();
    expect(state.shown).toBe(false);
  });
});
