import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PickerDocument } from "../_lib/picker-types";

// The component's search query is the first state in the render that starts as "", so the test presets it through the mocked useState.
// The preset is used once: a child that also starts a state as "" gets its own.
const ctl = vi.hoisted(() => ({ q: null as string | null }));
vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    useState: (initial: unknown) => {
      if (initial !== "" || ctl.q === null) return actual.useState(initial);
      const preset = ctl.q;
      ctl.q = null;
      return [preset, () => undefined];
    },
  };
});
vi.mock("./SharePointPicker", () => ({ SharePointPicker: () => null }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/documents/esigning/new",
  useSearchParams: () => new URLSearchParams(),
}));

import { DocumentSourcePanel } from "./DocumentSourcePanel";

const register: PickerDocument = {
  id: "d1",
  name: "Register of members.pdf",
  companyId: null,
  companyName: null,
  detail: "Other",
  blockedReason: null,
};

function render(vaultRows: PickerDocument[], companyId: string | null = null): string {
  return renderToStaticMarkup(
    <DocumentSourcePanel
      vaultRows={vaultRows}
      generatedRows={[]}
      addedSourceIds={new Set()}
      busy={false}
      onPick={() => {}}
      onUpload={() => {}}
      onAddSharePoint={() => {}}
      envelopeId={null}
      companyId={companyId}
      canLinkFolder={false}
      sharePointOn={false}
    />,
  );
}

beforeEach(() => {
  ctl.q = null;
});

describe("DocumentSourcePanel", () => {
  it("says no vault documents match a search, and offers Clear search", () => {
    ctl.q = "zzz";
    const html = render([register]);
    expect(html).toContain("No vault documents match “zzz”");
    expect(html).toContain("Clear search");
    expect(html).not.toContain("Nothing in this vault yet");
  });

  it("says the vault is empty only when nothing is searched", () => {
    const html = render([]);
    expect(html).toContain("Nothing in this vault yet");
    expect(html).not.toContain("Clear search");
  });

  it("has a preview link on every row that opens in a new tab and names the document", () => {
    const html = render([register]);
    expect(html).toMatch(/<a[^>]*href="\/documents\/vault\/d1\/file"[^>]*target="_blank"[^>]*aria-label="Preview Register of members.pdf in a new tab"/);
  });

  it("shows the search beside a short list, not only under a menu", () => {
    const html = render([register]);
    expect(html).toContain('placeholder="Search documents"');
    expect(html).not.toContain("Hide search");
  });

  it("labels the list as the panel of the chosen source tab", () => {
    expect(render([register])).toContain('role="tabpanel" id="doc-source-panel" aria-labelledby="doc-source-tab-vault"');
  });

  it("speaks of the company, not the whole vault, when a company's list is empty", () => {
    const html = render([], "c1");
    expect(html).toContain("No vault documents for this company yet");
    expect(html).not.toContain("Nothing in this vault yet");
  });

  it("shows every match of a search, with no first-eight cut or total count", () => {
    const rows = Array.from({ length: 50 }, (_, index) => ({ ...register, id: "d" + index, name: index < 12 ? "Match " + index : "Other " + index }));
    ctl.q = "match";
    const html = render(rows);
    expect(new Set(html.match(/Match \d+/g)).size).toBe(12);
    expect(html).not.toContain("More actions for the document list");
  });
});
