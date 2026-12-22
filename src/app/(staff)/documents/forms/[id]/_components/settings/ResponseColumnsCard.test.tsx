import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../../tests/helpers/find-elements";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
const mocks = vi.hoisted(() => ({ save: vi.fn() }));

vi.mock("react", async (original) => (await import("../../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("./use-settings-save", () => ({ useSettingsSave: () => ({ save: mocks.save, pending: false, error: null }) }));

import { SettingsSaveRow } from "./SettingsSaveRow";
import { ResponseColumnsCard } from "./ResponseColumnsCard";

const answerable = [
  { key: "name", label: "Full name" },
  { key: "email", label: "Email" },
  { key: "passport", label: "Passport" },
];

beforeEach(() => {
  slots.values.length = 0;
  vi.clearAllMocks();
});

describe("ResponseColumnsCard", () => {
  const card = (summaryKeys: string[], unknownSummaryKeyCount = 0) => {
    slots.next = 0;
    return ResponseColumnsCard({ formId: "ZZ-FORM-1", answerable, summaryKeys, unknownSummaryKeyCount });
  };
  const boxes = (tree: ReturnType<typeof card>) => findElements(tree, (element) => element.type === "input" && element.props.type === "checkbox");
  const textOf = (node: unknown): string => {
    if (typeof node === "string" || typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(textOf).join(" ");
    if (node && typeof node === "object" && "props" in node) return textOf((node as { props: { children?: unknown } }).props.children);
    return "";
  };

  it("lists the answerable questions in form order", () => {
    const tree = card([]);
    expect(boxes(tree)).toHaveLength(3);
    expect(textOf(tree)).toContain("Full name");
    expect(textOf(tree).indexOf("Full name")).toBeLessThan(textOf(tree).indexOf("Passport"));
  });

  it("ticks the stored columns", () => {
    const tree = card(["email", "passport"]);
    expect(boxes(tree).map((box) => box.props.checked)).toEqual([false, true, true]);
  });

  it("says that saved columns matching no question are dropped on save", () => {
    expect(textOf(card(["email"], 2))).toContain("Saving this list drops them.");
    expect(textOf(card(["email"], 0))).not.toContain("Saving this list drops them.");
  });

  it("saves an empty list when nothing is ticked", () => {
    boxes(card(["email"]))[1]!.props.onChange({ target: { checked: false } });
    findElements(card(["email"]), (element) => element.type === SettingsSaveRow)[0]!.props.onSave();
    expect(mocks.save).toHaveBeenCalledWith({ responseTable: { summaryFieldKeys: [] } });
  });

  it("saves the ticked questions in form order", () => {
    boxes(card(["email"]))[0]!.props.onChange({ target: { checked: true } });
    findElements(card(["email"]), (element) => element.type === SettingsSaveRow)[0]!.props.onSave();
    expect(mocks.save).toHaveBeenCalledWith({ responseTable: { summaryFieldKeys: ["name", "email"] } });
  });

  it("keeps a long name beside its box", () => {
    const names = findElements(card([]), (element) => element.type === "label").map((label) => label.props.className);
    expect(names).toEqual(["row-center check-row", "row-center check-row", "row-center check-row"]);
  });
});
