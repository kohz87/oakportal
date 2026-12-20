import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DraftRowActions } from "./DraftRowActions";
vi.mock("../actions/delete-form-draft-action", () => ({ deleteFormDraftAction: async () => ({ ok: true }) }));
vi.mock("../actions/extend-form-draft-action", () => ({ extendFormDraftAction: async () => ({ ok: true }) }));

const row = { id: "d1", expiresOn: "2027-01-15", who: "Kopi Lane" };

describe("DraftRowActions", () => {
  it("renders the More menu button with the person's name in its accessible label, and no dialog until used", () => {
    const html = renderToStaticMarkup(<DraftRowActions formId="f1" row={row} canExtend canDelete />);
    expect(html).toContain('aria-label="Actions for Kopi Lane"');
    expect(html).not.toContain("Why are you extending it?");
    expect(html).not.toContain("Why are you deleting it?");
  });

  it("shows nothing to a person who may neither extend nor delete", () => {
    expect(renderToStaticMarkup(<DraftRowActions formId="f1" row={row} canExtend={false} canDelete={false} />)).toBe("");
  });
});
