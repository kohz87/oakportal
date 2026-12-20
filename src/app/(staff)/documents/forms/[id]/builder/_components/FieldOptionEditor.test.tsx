import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElement } from "../../../../../../../../tests/helpers/find-element";
import { findElements } from "../../../../../../../../tests/helpers/find-elements";
import { optionRowsSchema } from "@/server/forms/option-row-schema";
import { newOptionDraft } from "../_lib/new-option-draft";
import type { OptionDraft } from "../_lib/option-draft";
import { FieldOptionRow } from "./FieldOptionRow";
import { FieldOptionEditor, type FieldOptionEditorField } from "./FieldOptionEditor";

const state = vi.hoisted(() => ({ slots: { values: [] as unknown[], next: 0 } }));
vi.mock("react", async (original) => (await import("../../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), state.slots));

describe("FieldOptionEditor", () => {
  function field(over: Partial<FieldOptionEditorField> = {}): FieldOptionEditorField {
    return { type: "MULTIPLE_CHOICE", optionDrafts: [], linkedPreset: null, ...over };
  }

  function html(value: FieldOptionEditorField, disabledReason?: string): string {
    return renderToStaticMarkup(<FieldOptionEditor field={value} disabledReason={disabledReason} />);
  }

  const ROWS: OptionDraft[] = [
    { ...newOptionDraft("Made up one"), origin: 0 },
    { ...newOptionDraft("Made up two"), origin: 1 },
  ];

  // A minimal document: the row is found by its id and every element it asks for records that it was focused.
  function stubDocument() {
    const focused: string[] = [];
    const row = { querySelector: (selector: string) => (selector.includes(":not(:disabled)") && selector.includes("down") ? null : { focus: () => focused.push(selector.replace(":not(:disabled)", "")) }) };
    const original = (globalThis as { document?: unknown }).document;
    (globalThis as { document?: unknown }).document = { querySelector: () => row };
    return { focused, restore: () => { (globalThis as { document?: unknown }).document = original; } };
  }

  it("a linked question names its list and shows no empty message", () => {
    const markup = html(field({ linkedPreset: { name: "Made up list", optionCount: 1 } }));
    expect(markup).toContain("Made up list");
    expect(markup).toContain("1 choice");
    expect(markup).toContain("Option lists on the Forms page");
    expect(markup).not.toContain("No choices yet");
    expect(markup).not.toContain("Add choice");
  });

  it("switching a start pick on in a single choice switches the other starts off", () => {
    const rows = [{ ...ROWS[0]!, defaultSelected: true }, { ...ROWS[1]! }];
    const first = render(field({ type: "SINGLE_CHOICE", optionDrafts: rows }));
    rowsOf(first)[1]!.props.onChange({ ...rows[1]!, defaultSelected: true }, true);
    const second = render(field({ type: "SINGLE_CHOICE", optionDrafts: rows }));
    expect(rowsOf(second).map((el) => el.props.row.defaultSelected)).toEqual([false, true]);
  });

  it("the rows it posts (with their nested choices and opened lists) pass the server's schema", () => {
    const withChild = { ...ROWS[0]!, openedChildren: ["k1"], children: [{ ...newOptionDraft("Kid"), origin: 0, originValue: "k1" }] };
    const tree = render(field({ optionDrafts: [withChild, ROWS[1]!] }));
    const input = findElements(tree, (el) => el.props.name === "optionRows")[0]!;
    const parsed = optionRowsSchema.safeParse(JSON.parse(input.props.value as string));
    expect(parsed.success).toBe(true);
    expect(JSON.parse(input.props.value as string)[0].openedChildren).toEqual(["k1"]);
    expect(JSON.parse(input.props.value as string)[0].children[0]).not.toHaveProperty("openedChildren");
  });

  it("carries the stored values the panel opened with", () => {
    const markup = html(field({ optionDrafts: [{ ...ROWS[0]!, originValue: "a" }, { ...ROWS[1]!, originValue: "b" }] }));
    expect(markup).toContain('name="optionsOpenedWith"');
    expect(markup).toContain("[&quot;a&quot;,&quot;b&quot;]");
  });

  it("renders a row per option", () => {
    const markup = html(field({ optionDrafts: ROWS }));
    expect(markup.split('class="opt-row"').length - 1).toBe(2);
  });

  beforeEach(() => {
    state.slots.values.length = 0;
  });

  // Each call reads the hooks from the first slot again, as a render does.
  const render = (value: FieldOptionEditorField = field({ optionDrafts: ROWS })) => {
    state.slots.next = 0;
    return FieldOptionEditor({ field: value });
  };
  const rowsOf = (tree: ReturnType<typeof render>) => findElements(tree, (el) => el.type === FieldOptionRow);
  const labelsOf = (tree: ReturnType<typeof render>) => rowsOf(tree).map((el) => (el.props.row as OptionDraft).label);
  const payloadLabels = (tree: ReturnType<typeof render>) => {
    const input = findElements(tree, (el) => el.props.name === "optionRows")[0]!;
    return (JSON.parse(input.props.value as string) as { label: string; origin: number | null }[]).map((row) => row.label);
  };
  const addChoice = (tree: ReturnType<typeof render>) => findElements(tree, (el) => el.props.children === "Add choice")[0]!;

  it("Add choice appends a row", () => {
    const first = render();
    addChoice(first).props.onClick();
    const second = render();
    expect(labelsOf(second)).toEqual(["Made up one", "Made up two", ""]);
    expect(payloadLabels(second)).toEqual(["Made up one", "Made up two", ""]);
  });

  // BUG: the editor has no focus handling at all (no ref, effect or autoFocus), so the new label is not focused.
  it("Add choice focuses the new label", () => {
    const { focused, restore } = stubDocument();
    try {
      const first = render();
      addChoice(first).props.onClick();
      render();
      expect(focused).toEqual(['input[aria-label$="label"]']);
    } finally {
      restore();
    }
  });

  it("Move down reorders and announces the new position", () => {
    const first = render();
    rowsOf(first)[0]!.props.onMove(0, 1);
    const second = render();
    expect(labelsOf(second)).toEqual(["Made up two", "Made up one"]);
    expect(payloadLabels(second)).toEqual(["Made up two", "Made up one"]);
    const live = findElements(second, (el) => el.props["aria-live"] === "polite")[0]!;
    expect(live.props.children).toBe("Moved to position 2 of 2");
    // The moved row keeps its identity, so a keyed row (and its focus) stays with it.
    expect(rowsOf(second)[1]!.key).toBe(rowsOf(first)[0]!.key);
    expect(payloadLabels(second).length).toBe(2);
  });

  // BUG: nothing restores focus to the moved row; only the key is kept, and the buttons move with the row.
  it("Move down keeps focus on the moved row", () => {
    const { focused, restore } = stubDocument();
    try {
      const first = render();
      rowsOf(first)[0]!.props.onMove(0, 1);
      render();
      expect(focused).toEqual(["[aria-label$=\"up\"]"]);
    } finally {
      restore();
    }
  });

  it("Remove drops a row", () => {
    const first = render();
    rowsOf(first)[0]!.props.onRemove();
    const second = render();
    expect(labelsOf(second)).toEqual(["Made up two"]);
    expect(payloadLabels(second)).toEqual(["Made up two"]);
  });

  it("pasting three lines makes three rows", () => {
    const first = render();
    rowsOf(first)[0]!.props.onPasteLines(["ZZ UX A", "ZZ UX B", "ZZ UX C"]);
    const second = render();
    expect(labelsOf(second)).toEqual(["ZZ UX A", "ZZ UX B", "ZZ UX C", "Made up two"]);
    expect(findElement(second, FieldOptionRow)).not.toBeNull();
  });

  it("the hidden input holds the rows as JSON with origins", () => {
    const markup = html(field({ optionDrafts: ROWS }));
    expect(markup).toContain('name="optionRows"');
    expect(markup).toContain("&quot;origin&quot;:0");
  });

  it("linked questions are read-only with the list name", () => {
    const markup = html(field({ optionDrafts: ROWS, linkedPreset: { name: "Made up list" } }));
    expect(markup).toContain("Made up list");
    expect(markup).not.toContain('name="optionRows"');
    expect(markup).not.toContain("Add choice");
  });

  it("empty state", () => {
    expect(html(field())).toContain("No choices yet. Add the first one.");
  });
});
