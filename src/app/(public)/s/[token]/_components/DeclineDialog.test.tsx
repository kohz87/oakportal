import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { findElement } from "../../../../../../tests/helpers/find-element";
import { DeclineDialog } from "./DeclineDialog";

const state = vi.hoisted(() => ({ reason: "" }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useState: (initial: unknown) => [state.reason || initial, () => undefined],
}));
vi.mock("./use-online", () => ({ useOnline: () => true }));

describe("DeclineDialog", () => {
  // Every element of the tree, in order, to pick out the submit button.
  function all(node: ReactNode): ReactElement<Record<string, unknown>>[] {
    if (Array.isArray(node)) return node.flatMap(all);
    if (!node || typeof node !== "object" || !("props" in node)) return [];
    const element = node as ReactElement<Record<string, unknown>>;
    return [element, ...all(element.props.children as ReactNode)];
  }
  const submitDisabled = (reason: string) => {
    state.reason = reason;
    const tree = DeclineDialog({ token: "made-up", onClose: vi.fn(), onSubmitting: vi.fn() });
    return all(tree).find((element) => element.props.type === "submit")?.props.disabled === true;
  };

  it("posts the reason to the same decline route with the same field name", () => {
    state.reason = "";
    const html = renderToStaticMarkup(<DeclineDialog token="made-up" onClose={vi.fn()} onSubmitting={vi.fn()} />);
    expect(html).toContain('action="/s/made-up/decline"');
    expect(html).toContain('name="reason"');
    expect(html).toContain('minLength="3"');
    expect(html).toContain('maxLength="500"');
  });

  it("explains what declining does, before the reason", () => {
    state.reason = "";
    const html = renderToStaticMarkup(<DeclineDialog token="made-up" onClose={vi.fn()} onSubmitting={vi.fn()} />);
    expect(html).toContain("Declining stops the whole envelope for everyone.");
  });

  it("keeps Decline to sign off until there are three characters", () => {
    expect(submitDisabled("ab")).toBe(true);
    expect(submitDisabled("abc")).toBe(false);
  });

  it("finds the first element, to show it is a plain form for the post", () => {
    state.reason = "";
    const tree = DeclineDialog({ token: "made-up", onClose: vi.fn(), onSubmitting: vi.fn() });
    expect(findElement(tree, "form")).not.toBeNull();
  });
});
