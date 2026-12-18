import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui";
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

  const filled = { fields: { f1: "on" }, signature: "data:image/png;base64,AAAA", initials: "" };
  const guide = { done: 1, total: 3, noun: "signed" as const, onNext: vi.fn() };
  const buttons = (tree: unknown): { onClick(): void }[] => {
    if (Array.isArray(tree)) return tree.flatMap(buttons);
    if (typeof tree !== "object" || tree === null || !("props" in tree)) return [];
    const element = tree as { type: unknown; props: { children?: unknown; onClick(): void } };
    return element.type === Button ? [element.props] : buttons(element.props.children);
  };

  it("drops the name line once the box is signed, and keeps the bubble", () => {
    const signature: SignField = { ...field, type: "SIGNATURE", name: "Signature", required: true };
    const signed = renderToStaticMarkup(<FieldCaption field={signature} answers={filled} guide={guide} />);
    expect(signed).not.toContain(" · required");
    expect(signed).not.toContain("sgn-caption-need");
    expect(signed).toContain("sgn-caption-bubble");
    expect(renderToStaticMarkup(<FieldCaption field={signature} answers={{ ...filled, fields: {} }} guide={guide} />)).toContain(" · required");
  });

  it("keeps a ticked box's statement on the page, without saying required", () => {
    const tick: SignField = { ...field, type: "CHECKBOX", name: "ZZ UX TEST I agree to the terms", required: true };
    const html = renderToStaticMarkup(<FieldCaption field={tick} answers={{ ...filled, fields: { f1: "on" } }} guide={guide} />);
    expect(html).toContain("<span>ZZ UX TEST I agree to the terms</span></span>");
    expect(html).not.toContain(" · required");
  });

  it("keeps a filled field's problem without its name line, and a date's line always", () => {
    const answers = { ...filled, fields: { f1: "typed" } };
    const html = renderToStaticMarkup(<FieldCaption field={field} answers={answers} problem="ZZ UX TEST problem." />);
    expect(html).toContain("ZZ UX TEST problem.");
    expect(html).not.toContain(" · optional");
    expect(renderToStaticMarkup(<FieldCaption field={{ ...field, type: "DATE_SIGNED" }} answers={answers} />)).toContain(" · filled in for you");
  });

  it("counts what is signed in a bubble that leads to the next field", () => {
    const html = renderToStaticMarkup(<FieldCaption field={field} guide={guide} />);
    expect(html).toContain("<span>1 out of 3 signed</span> <span>Click to continue to next field</span>");
    const [next] = buttons(FieldCaption({ field, guide }));
    next!.onClick();
    expect(guide.onNext).toHaveBeenCalled();
  });

  it("says all are complete in a bubble that cannot be clicked", () => {
    const html = renderToStaticMarkup(<FieldCaption field={field} guide={{ ...guide, done: 3 }} />);
    expect(html).toContain("<span>3 out of 3 signed</span> <span>All required fields are complete.</span>");
    expect(html).not.toContain("<button");
  });

  it("stays clickable on the only field left, as in the old product", () => {
    const html = renderToStaticMarkup(<FieldCaption field={{ ...field, required: true }} guide={{ ...guide, done: 0, total: 1 }} answers={{ ...filled, fields: {} }} />);
    expect(html).toContain("0 out of 1 signed");
    expect(html).toContain("Click to continue to next field");
    expect(html).toContain("<button");
  });

  it("offers no Change button on a signed box: the box itself changes it", () => {
    const html = renderToStaticMarkup(<FieldCaption field={{ ...field, type: "SIGNATURE" }} answers={filled} guide={guide} />);
    expect(html).not.toContain("Change");
    expect(html.match(/<button/g)).toHaveLength(1);
  });

  const phone = { width: 358, height: 507 };
  const sideOf = (html: string) => /data-side="([a-z]+)"/.exec(html)?.[1];

  it("flips to the left of a box near the right edge of a phone's page", () => {
    expect(sideOf(renderToStaticMarkup(<FieldCaption field={{ ...field, x: 0.65, width: 0.3 }} shown={phone} guide={guide} />))).toBe("left");
  });

  it("keeps the guide off a box stacked under it", () => {
    const box = { ...field, x: 0.05, width: 0.9, y: 0.02 };
    const under = { ...box, id: "under", y: 0.08 };
    expect(sideOf(renderToStaticMarkup(<FieldCaption field={box} shown={phone} />))).toBe("below");
    expect(sideOf(renderToStaticMarkup(<FieldCaption field={box} others={[box, under]} shown={phone} />))).toBe("clear");
  });

  it("places by its measured size once drawn", () => {
    const place = (own?: { width: number; height: number }) => sideOf(renderToStaticMarkup(<FieldCaption field={field} shown={phone} own={own} guide={guide} />));
    expect(place()).toBe("right");
    expect(place({ width: 300, height: 80 })).toBe("above");
  });
});
