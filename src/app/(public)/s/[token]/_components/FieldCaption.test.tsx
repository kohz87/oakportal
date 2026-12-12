import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { SignField } from "../_lib/signing-model";
import { FieldCaption } from "./FieldCaption";

describe("FieldCaption", () => {
  const field: SignField = { id: "f1", documentId: "d1", documentName: "Share transfer.pdf", type: "TEXT", page: 1, x: 0.1, y: 0.2, width: 0.3, height: 0.05, name: "Note", required: false, value: "" };
  const render = (over: Partial<SignField>) => renderToStaticMarkup(<FieldCaption field={{ ...field, ...over }} />);

  it("says optional, required, or that the date is filled in", () => {
    expect(render({})).toContain(" · optional");
    expect(render({ required: true })).toContain(" · required");
    expect(render({ type: "DATE_SIGNED" })).toContain(" · filled in for you");
  });

  it("stays on the page: under the box, from the right on the right half, above it at the foot", () => {
    expect(render({})).toContain("left:10%");
    expect(render({})).toContain("top:25%");
    const percent = (html: string, side: string) => Number(new RegExp(";?" + side + ":([0-9.]+)%").exec(html)?.[1]);
    expect(percent(render({ x: 0.6 }), "right")).toBeCloseTo(10);
    expect(percent(render({ y: 0.9 }), "bottom")).toBeCloseTo(10);
  });

  it("moves off a box stacked under it: above, or beside when both are taken", () => {
    const under = { ...field, id: "under", y: 0.26 };
    const over = { ...field, id: "over", y: 0.14 };
    const moved = renderToStaticMarkup(<FieldCaption field={field} others={[field, under]} />);
    expect(moved).toContain("bottom:80%");
    expect(moved).not.toContain("top:");
    const squeezed = renderToStaticMarkup(<FieldCaption field={field} others={[over, field, under]} />);
    expect(squeezed).toContain("left:40%");
    expect(squeezed).toContain("top:20%");
  });
});
