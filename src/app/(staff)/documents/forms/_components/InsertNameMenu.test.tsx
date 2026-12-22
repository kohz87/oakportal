import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { MoreMenu } from "@/components/ui";
import { findElements } from "../../../../../../tests/helpers/find-elements";
import { InsertNameMenu, type InsertNameMenuProps } from "./InsertNameMenu";

const variables = [
  { name: "form_title", description: "The name of the form" },
  { name: "submission_id", description: "The reference number of the response" },
];
const questions = [{ key: "passport", label: "Passport" }];

describe("InsertNameMenu", () => {
  // All the words in a tree of elements, joined with spaces.
  const text = (node: unknown): string => {
    if (typeof node === "string" || typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(text).join(" ");
    if (node && typeof node === "object" && "props" in node) return text((node as { props: { children?: unknown } }).props.children);
    return "";
  };

  const props = (over: Partial<InsertNameMenuProps> = {}): InsertNameMenuProps => ({
    label: "Insert a name part",
    variables,
    questions,
    onInsert: vi.fn(),
    ...over,
  });

  // The menu element and its open list: the menu is called with its close function, as it is when open.
  const openList = (menuProps: InsertNameMenuProps, close: () => void = () => undefined) => {
    const menu = findElements(InsertNameMenu(menuProps), (element) => element.type === MoreMenu)[0]!;
    return { menu, items: (menu.props.children as (close: () => void) => ReactNode)(close) };
  };

  it("is an Insert button with the given label", () => {
    const { menu } = openList(props());
    expect(menu.props.text).toBe("Insert");
    expect(menu.props.label).toBe("Insert a name part");
  });

  it("lists the response details first, then the answers, with plain words and no brackets", () => {
    const { items } = openList(props());
    const shown = text(items);
    expect(shown).toContain("About the response");
    expect(shown).toContain("The name of the form");
    expect(shown.indexOf("About the response")).toBeLessThan(shown.indexOf("Answers"));
    expect(shown).toContain("Passport");
    expect(shown).not.toContain("[");
  });

  it("uses the list class that scrolls a long list", () => {
    const { items } = openList(props());
    expect(findElements(items, (element) => element.props.className === "stack tight frm-insert-list")).toHaveLength(1);
  });

  it("choosing a detail passes its name and closes the list", () => {
    const onInsert = vi.fn();
    const close = vi.fn();
    const { items } = openList(props({ onInsert }), close);
    const button = findElements(items, (element) => element.type === "button" && text(element.props.children) === "The reference number of the response")[0]!;
    button.props.onClick();
    expect(onInsert).toHaveBeenCalledWith("submission_id");
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("choosing an answer passes its key, not its label", () => {
    const onInsert = vi.fn();
    const { items } = openList(props({ onInsert }));
    const button = findElements(items, (element) => element.type === "button" && text(element.props.children) === "Passport")[0]!;
    button.props.onClick();
    expect(onInsert).toHaveBeenCalledWith("passport");
  });

  it("shows no Answers heading when there are no questions", () => {
    const { items } = openList(props({ questions: [] }));
    expect(text(items)).not.toContain("Answers");
  });
});
