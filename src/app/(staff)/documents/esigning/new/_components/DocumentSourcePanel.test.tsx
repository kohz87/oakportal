import { renderToStaticMarkup } from "react-dom/server";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import { beforeEach, describe, expect, it, vi } from "vitest";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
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
  beforeEach(() => {
    slots.values.length = 0;
    tabs.length = 0;
  });

  it("starts on the vault list of the envelope's company, labelled as the panel of its tab", () => {
    const html = renderToStaticMarkup(
      <DocumentSourcePanel addedSourceIds={new Set()} busy={false} onPick={() => {}} onUpload={() => {}} onAddSharePoint={() => {}} envelopeId={null} companyId="c1" canLinkFolder={false} sharePointOn={false} />,
    );
    expect(html).toContain('role="tabpanel" id="doc-source-panel" aria-labelledby="doc-source-tab-vault"');
    expect(tabs).toEqual([{ source: "VAULT", companyId: "c1" }]);
  });

  it("keeps the panel as tall as the tab it replaces until the new tab says it has its list", () => {
    const props = { addedSourceIds: new Set<string>(), busy: false, onPick: () => {}, onUpload: () => {}, onAddSharePoint: () => {}, envelopeId: null, companyId: "c1", canLinkFolder: false, sharePointOn: true };
    const call = () => {
      slots.next = 0;
      return DocumentSourcePanel(props);
    };
    const panelOf = (tree: ReturnType<typeof call>) => findElements(tree, (element) => element.props?.role === "tabpanel")[0]!;
    // The panel's element is the third slot (source, query, then the hook's ref); it measures 640 px tall, as the browser would say.
    slots.values[2] = { current: { offsetHeight: 640, offsetWidth: 500 } };
    const vaultTree = call();
    call();
    expect(panelOf(vaultTree).props.style).toBeUndefined();
    expect(panelOf(vaultTree).props.className).toBe("esg-source-panel");
    // Choose Generated: the same panel element carries the old height.
    findElements(call(), (element) => element.props?.onChange && element.props?.sharePointOn !== undefined)[0]!.props.onChange("generated");
    // The render that sees the new tab sets the hold (React renders again at once; the stand-in needs a second call).
    call();
    const held = panelOf(call());
    expect(held.props.style).toEqual({ minHeight: 640, transition: "none" });
    // The new tab reports it has its list: the hold goes.
    findElements(call(), (element) => typeof element.props?.onSettled === "function")[0]!.props.onSettled();
    expect(panelOf(call()).props.style).toBeUndefined();
  });
});
