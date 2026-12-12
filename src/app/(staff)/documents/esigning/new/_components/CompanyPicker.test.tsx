import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CompanyPicker } from "./CompanyPicker";

const seen = vi.hoisted(() => ({ props: null as Record<string, unknown> | null }));

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/app/(staff)/_shared/CompanyPicker", () => ({
  CompanyPicker: (props: Record<string, unknown>) => {
    seen.props = props;
    return null;
  },
}));

describe("wizard CompanyPicker", () => {
  it("does not make the envelope ad hoc when the box is emptied", () => {
    renderToStaticMarkup(
      <CompanyPicker
        companies={[]}
        companyId="c1"
        companyName="Kopi Lane Holdings Pte. Ltd."
        busy={false}
        onPick={() => undefined}
      />,
    );
    expect(seen.props?.clearOnEmpty).toBe(false);
    expect(seen.props?.emptyLabel).toBe("No company (ad hoc signing)");
  });

  it("lets the company box run the card's width, like the title box above it", () => {
    const html = renderToStaticMarkup(<CompanyPicker companies={[]} companyId={null} companyName={null} busy={false} onPick={() => undefined} />);
    expect(html).not.toContain("cofield");
  });
});
