import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../../tests/helpers/find-elements";
import type { EditableField } from "../_lib/editable-field";
import { BuilderCanvas, type BuilderCanvasProps } from "./BuilderCanvas";
import { BuilderFieldRow } from "./BuilderFieldRow";
import { BuilderFieldSearch } from "./BuilderFieldSearch";
import { FieldDragHandle } from "./FieldDragHandle";
import { FieldRowMenu } from "./FieldRowMenu";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("../actions/reorder-form-fields-action", () => ({ reorderFormFieldsAction: vi.fn() }));
// The rows and the menu are drawn by their own tests; here only their elements matter.
vi.mock("./BuilderFieldRow", () => ({ BuilderFieldRow: () => null }));
vi.mock("./AddFieldForm", () => ({ AddFieldForm: () => null }));
vi.mock("../actions/duplicate-form-field-action", () => ({ duplicateFormFieldAction: vi.fn() }));
vi.mock("../actions/remove-form-field-action", () => ({ removeFormFieldAction: vi.fn() }));

import { reorderFormFieldsAction } from "../actions/reorder-form-fields-action";


describe("BuilderCanvas", () => {
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const question = (n: number, label: string): EditableField => ({ id: "f" + n, version: "v1", key: "q" + n, label, type: "SHORT_TEXT", isRequired: false, choices: [], mapTo: null, presetId: null, condition: null });
const six = [question(1, "Company name"), question(2, "Email address"), question(3, "Phone"), question(4, "Dormant details"), question(5, "Notes"), question(6, "Contact email")];

// Calls the canvas afresh (state kept between calls, as React keeps it) and returns the tree it draws.
const draw = (props: Partial<BuilderCanvasProps> & { fields: EditableField[] }) => {
  slots.next = 0;
  return BuilderCanvas({ formId: "form_1", presets: [], canEdit: true, ...props });
};
const handles = (tree: ReturnType<typeof draw>) => findElements(tree, (element) => element.type === FieldDragHandle);
const rowIds = (tree: ReturnType<typeof draw>) => findElements(tree, (element) => element.type === BuilderFieldRow).map((element) => element.props.field.id as string);
const search = (tree: ReturnType<typeof draw>) => findElements(tree, (element) => element.type === BuilderFieldSearch)[0];
const liveText = (tree: ReturnType<typeof draw>) => findElements(tree, (element) => element.props["aria-live"] === "polite" && element.props.className === "sr-only")[0]?.props.children;
  beforeEach(() => {
    slots.values.length = 0;
    vi.clearAllMocks();
    vi.mocked(reorderFormFieldsAction).mockResolvedValue({ ok: true, formId: "form_1" });
  });

  it("offers only questions that take an answer to a condition, so a new one never starts on a page break", () => {
    const pageBreak: EditableField = { ...question(1, "Page 2"), type: "PAGE_BREAK" };
    const words: EditableField = { ...question(2, "Read this"), type: "PARAGRAPH" };
    const tree = draw({ fields: [pageBreak, words, question(3, "Phone"), question(4, "Notes")] });
    const last = findElements(tree, (element) => element.type === BuilderFieldRow).at(-1)!;
    expect(last.props.earlierFields.map((other: { key: string }) => other.key)).toEqual(["q3"]);
  });

  it("shows the search box only with more than five questions", () => {
    expect(search(draw({ fields: six.slice(0, 5) }))).toBeUndefined();
    expect(search(draw({ fields: six }))).toBeDefined();
  });

  it("filters the rows to the matches and says so when none match", () => {
    draw({ fields: six });
    search(draw({ fields: six })).props.onChange("email");
    expect(rowIds(draw({ fields: six }))).toEqual(["f2", "f6"]);
    search(draw({ fields: six })).props.onChange("zzz");
    const empty = findElements(draw({ fields: six }), (element) => element.props.title === "No questions match.");
    expect(empty).toHaveLength(1);
    expect(rowIds(draw({ fields: six }))).toEqual([]);
  });

  it("disables the handles while a search is on", () => {
    draw({ fields: six });
    search(draw({ fields: six })).props.onChange("phone");
    expect(handles(draw({ fields: six })).every((element) => element.props.disabled === true)).toBe(true);
  });

  it("moves a question down with ArrowDown, saves the new order and announces it", async () => {
    draw({ fields: six });
    handles(draw({ fields: six }))[1]!.props.onMove(1);
    await settle();
    expect(reorderFormFieldsAction).toHaveBeenCalledWith({ formId: "form_1", fieldIds: ["f1", "f3", "f2", "f4", "f5", "f6"] });
    expect(liveText(draw({ fields: six }))).toBe("Moved to position 3 of 6");
  });

  it("puts the old order back and shows the message when saving fails", async () => {
    vi.mocked(reorderFormFieldsAction).mockResolvedValue({ ok: false, error: "The question list changed. Reload the builder and try again.", fieldErrors: {} });
    draw({ fields: six });
    handles(draw({ fields: six }))[1]!.props.onMove(1);
    await settle();
    const tree = draw({ fields: six });
    expect(rowIds(tree)).toEqual(["f1", "f2", "f3", "f4", "f5", "f6"]);
    const error = findElements(tree, (element) => element.props.className === "form-error")[0];
    expect(error?.props.children).toBe("The question list changed. Reload the builder and try again.");
  });

  it("draws no handles and no menu for a read-only user", () => {
    const tree = draw({ fields: six, canEdit: false });
    expect(handles(tree)).toHaveLength(0);
    expect(findElements(tree, (element) => element.type === FieldRowMenu)).toHaveLength(0);
  });

  it("says there are no questions yet when the form is empty", () => {
    expect(JSON.stringify(draw({ fields: [] }))).toContain("No questions yet. Use Add field below.");
  });

  it("draws a question the server inserted in the middle where the server put it, and posts that order on the next move", async () => {
    draw({ fields: six });
    const withCopy = [...six.slice(0, 2), question(7, "Email address (copy)"), ...six.slice(2)];
    expect(rowIds(draw({ fields: withCopy }))).toEqual(["f1", "f2", "f7", "f3", "f4", "f5", "f6"]);
    handles(draw({ fields: withCopy }))[0].props.onMove(1);
    await settle();
    expect(reorderFormFieldsAction).toHaveBeenCalledWith({ formId: "form_1", fieldIds: ["f2", "f1", "f7", "f3", "f4", "f5", "f6"] });
  });

  it("follows the server when the order changed from outside, such as a move from the panel", () => {
    draw({ fields: six });
    const swapped = [six[1], six[0], ...six.slice(2)];
    expect(rowIds(draw({ fields: swapped }))).toEqual(["f2", "f1", "f3", "f4", "f5", "f6"]);
  });

  it("puts the old order back and allows the next move when the network fails", async () => {
    vi.mocked(reorderFormFieldsAction).mockRejectedValueOnce(new Error("offline"));
    draw({ fields: six });
    handles(draw({ fields: six }))[0].props.onMove(1);
    await settle();
    expect(rowIds(draw({ fields: six }))).toEqual(["f1", "f2", "f3", "f4", "f5", "f6"]);
    handles(draw({ fields: six }))[0].props.onMove(1);
    await settle();
    expect(reorderFormFieldsAction).toHaveBeenCalledTimes(2);
  });

  it("does not bring a dragged order back when the server's list later returns to an earlier order", async () => {
    draw({ fields: six });
    handles(draw({ fields: six }))[0].props.onMove(1);
    await settle();
    const saved = [six[1], six[0], ...six.slice(2)];
    expect(rowIds(draw({ fields: saved }))).toEqual(["f2", "f1", "f3", "f4", "f5", "f6"]);
    // Moved back from the question panel: the server's order is the original again.
    expect(rowIds(draw({ fields: six }))).toEqual(["f1", "f2", "f3", "f4", "f5", "f6"]);
    handles(draw({ fields: six }))[1].props.onMove(1);
    await settle();
    expect(reorderFormFieldsAction).toHaveBeenLastCalledWith({ formId: "form_1", fieldIds: ["f1", "f3", "f2", "f4", "f5", "f6"] });
  });

  it("keeps a row's key (and so its focus) when it moves to first place or across a page break", () => {
    const keysOf = (tree: ReturnType<typeof draw>) => findElements(tree, (element) => typeof element.props.id === "string" && element.props.id.startsWith("field-")).map((element) => [String(element.props.id).slice(6), element.key]);
    const pageBreak = { ...question(9, "Next page"), type: "PAGE_BREAK" as const };
    const before = [six[0], six[1], pageBreak, six[2]];
    const after = [six[1], six[0], pageBreak, six[2]];
    const keyOf = (pairs: unknown[][], id: string) => pairs.find(([rowId]) => rowId === id)?.[1];
    expect(keyOf(keysOf(draw({ fields: before })), "f1")).toBe("f1");
    expect(keyOf(keysOf(draw({ fields: after })), "f1")).toBe("f1");
    const across = [six[0], pageBreak, six[1], six[2]];
    expect(keyOf(keysOf(draw({ fields: across })), "f2")).toBe("f2");
  });

  it("ignores a drag of text from a box inside a row, and does not take over drops when no row is being dragged", () => {
    const rowOf = (id: string) => findElements(draw({ fields: six }), (element) => element.props.id === "field-" + id)[0]!;
    expect(rowOf("f1").props.onDrop).toBeUndefined();
    const row = { name: "row" };
    rowOf("f1").props.onDragStart({ target: { name: "text box" }, currentTarget: row, dataTransfer: { setData: vi.fn() } });
    expect(rowOf("f1").props.className).not.toContain("frm-dragging");
    expect(rowOf("f2").props.onDrop).toBeUndefined();
    rowOf("f1").props.onDragStart({ target: row, currentTarget: row, dataTransfer: { setData: vi.fn() } });
    expect(rowOf("f1").props.className).toContain("frm-dragging");
    expect(rowOf("f2").props.onDrop).toBeDefined();
  });
});
