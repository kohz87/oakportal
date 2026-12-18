import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const tabs = vi.hoisted(() => [] as { source: string; companyId: string | null }[]);
vi.mock("./SharePointPicker", () => ({ SharePointPicker: () => null }));
vi.mock("./PickerDocumentsTab", () => ({
  PickerDocumentsTab: (props: { source: string; companyId: string | null }) => {
    tabs.push({ source: props.source, companyId: props.companyId });
    return null;
  },
}));

import { DocumentSourcePanel } from "./DocumentSourcePanel";

// The panel only chooses the source; the lists themselves are tested in PickerDocumentsTab.test.tsx.
describe("DocumentSourcePanel", () => {
  it("starts on the vault list of the envelope's company, labelled as the panel of its tab", () => {
    const html = renderToStaticMarkup(
      <DocumentSourcePanel addedSourceIds={new Set()} busy={false} onPick={() => {}} onUpload={() => {}} onAddSharePoint={() => {}} envelopeId={null} companyId="c1" canLinkFolder={false} sharePointOn={false} />,
    );
    expect(html).toContain('role="tabpanel" id="doc-source-panel" aria-labelledby="doc-source-tab-vault"');
    expect(tabs).toEqual([{ source: "VAULT", companyId: "c1" }]);
  });
});
