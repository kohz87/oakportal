import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { WizardDocument } from "../_lib/wizard-types";
import { EnvelopeDocRow, type EnvelopeDocRowProps } from "./EnvelopeDocRow";

const deed: WizardDocument = {
  envelopeDocumentId: "d1",
  name: "ZZ UX TEST deed",
  pageCount: 2,
  sourceLabel: "Upload",
  sourceId: null,
  visibility: "EVERYONE",
} as WizardDocument;

describe("EnvelopeDocRow order buttons", () => {
  const render = (patch: Partial<EnvelopeDocRowProps> = {}) =>
    renderToStaticMarkup(
      <EnvelopeDocRow document={deed} index={1} count={3} busy={false} previewHref="/preview" onMove={() => undefined} onRemove={() => undefined} {...patch} />,
    );
  // The whole opening tag of the button labelled `label`, so its disabled state can be read.
  const buttonTag = (html: string, label: string) => html.match(new RegExp('<button[^>]*aria-label="' + label + '"[^>]*>'))?.[0] ?? "";

  it("reads Up and Down, with arrow icons and screen-reader labels", () => {
    const html = render();
    expect(html).toContain(">Up</button>");
    expect(html).toContain(">Down</button>");
    expect(buttonTag(html, "Move up: ZZ UX TEST deed")).not.toBe("");
    expect(buttonTag(html, "Move down: ZZ UX TEST deed")).not.toBe("");
    expect(html.match(/<button[^>]*aria-label="Move (up|down): ZZ UX TEST deed"[^>]*>[\s\S]*?<\/button>/g)?.every((button) => button.includes("<svg"))).toBe(true);
  });

  it("disables Up on the first document and Down on the last", () => {
    const first = render({ index: 0 });
    expect(buttonTag(first, "Move up: ZZ UX TEST deed")).toContain("disabled");
    expect(buttonTag(first, "Move down: ZZ UX TEST deed")).not.toContain("disabled");
    const last = render({ index: 2 });
    expect(buttonTag(last, "Move up: ZZ UX TEST deed")).not.toContain("disabled");
    expect(buttonTag(last, "Move down: ZZ UX TEST deed")).toContain("disabled");
  });

  it("disables both while busy", () => {
    const html = render({ busy: true });
    expect(buttonTag(html, "Move up: ZZ UX TEST deed")).toContain("disabled");
    expect(buttonTag(html, "Move down: ZZ UX TEST deed")).toContain("disabled");
  });

  it("no longer says Earlier or Later", () => {
    const html = render();
    expect(html).not.toContain("Earlier");
    expect(html).not.toContain("Later");
  });
});
