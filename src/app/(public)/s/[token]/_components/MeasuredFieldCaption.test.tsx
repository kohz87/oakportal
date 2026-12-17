import { describe, expect, it, vi } from "vitest";
import { findElement } from "../../../../../../tests/helpers/find-element";
import { FieldCaption } from "./FieldCaption";
import { MeasuredFieldCaption } from "./MeasuredFieldCaption";

vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useRef: (initial: unknown) => ({ current: initial }),
}));
const measured = vi.hoisted(() => ({ refs: [] as unknown[] }));
vi.mock("./use-shown-size", () => ({
  useShownSize: (ref: unknown) => {
    measured.refs.push(ref);
    return { width: 300, height: 80 };
  },
}));

describe("MeasuredFieldCaption", () => {
  it("measures the guide it draws and places it by that size", () => {
    const field = { id: "f1", documentId: "d1", documentName: "ZZ UX TEST.pdf", type: "TEXT", page: 1, x: 0.1, y: 0.2, width: 0.3, height: 0.05, name: "ZZ UX TEST note", required: true, value: "" };
    const caption = findElement<{ own: unknown; spanRef: unknown; field: unknown }>(MeasuredFieldCaption({ field }), FieldCaption)!.props;
    expect(caption.own).toEqual({ width: 300, height: 80 });
    expect(caption.spanRef).toBe(measured.refs[0]);
    expect(caption.field).toBe(field);
  });
});
