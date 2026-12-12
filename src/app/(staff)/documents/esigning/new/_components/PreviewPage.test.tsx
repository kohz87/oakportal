import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WizardField } from "../_lib/wizard-types";
import { PreviewPage } from "./PreviewPage";

// Records the props the page passes to the field canvas, so the test can see which fields reach it.
const seen = vi.hoisted(() => ({ props: [] as Array<Record<string, unknown>> }));

vi.mock("./FieldCanvas", () => ({
  FieldCanvas: (props: Record<string, unknown>) => {
    seen.props.push(props);
    return null;
  },
}));

describe("PreviewPage", () => {
  const f = (key: string, extra: Partial<WizardField> = {}): WizardField => ({ key, documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, required: true, label: "", ...extra });

  beforeEach(() => {
    seen.props = [];
  });

  it("passes only the fields of its page, read only", () => {
    renderToStaticMarkup(<PreviewPage src="x" page={2} fields={[f("1", { page: 1 }), f("2", { page: 2 })]} signers={[]} />);
    const props = seen.props[0];
    expect((props.fields as WizardField[]).map((field) => field.key)).toEqual(["2"]);
    expect(props.readOnly).toBe(true);
  });

  it("starts at the full width of the box", () => {
    const html = renderToStaticMarkup(<PreviewPage src="x" page={1} fields={[]} signers={[]} />);
    expect(html).toContain("esg-prev-box");
    expect(html).toContain("--fit:100%");
  });
});
