import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WizardDocument } from "../_lib/wizard-types";
import { EnvelopeDocsCard } from "./EnvelopeDocsCard";

const seen = vi.hoisted(() => ({
  cells: [] as unknown[],
  index: 0,
  row: null as null | { onRemove: () => void },
  confirm: null as null | { open: boolean; title: string; onConfirm: () => void },
}));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (initial: unknown) => {
    const at = seen.index++;
    if (!(at in seen.cells)) seen.cells[at] = initial;
    return [seen.cells[at], (next: unknown) => (seen.cells[at] = next)];
  },
}));
vi.mock("@/components/ui", () => ({
  Card: ({ subtitle, className, children }: { subtitle?: string; className?: string; children: React.ReactNode }) => (
    <div className={className}>
      {subtitle}
      {children}
    </div>
  ),
  EmptyState: (props: { title: string }) => <p>{props.title}</p>,
  ConfirmDialog: (props: { open: boolean; title: string; onConfirm: () => void }) => {
    seen.confirm = props;
    return null;
  },
}));
vi.mock("./EnvelopeDocRow", () => ({
  EnvelopeDocRow: (props: { onRemove: () => void }) => {
    seen.row = props;
    return null;
  },
}));

const documents: WizardDocument[] = [
  { envelopeDocumentId: "d1", name: "Loan", pageCount: 1, hash: "zz", sourceLabel: "Upload", sourceId: null, visibility: "EVERYONE", companyId: null },
];

describe("EnvelopeDocsCard", () => {
  beforeEach(() => {
    seen.cells = [];
  });

  it("says there are no documents, without pointing to a side a phone does not have", () => {
    const html = renderToStaticMarkup(<EnvelopeDocsCard envelopeId={null} documents={[]} busy={false} onMove={() => undefined} onRemove={() => undefined} />);
    expect(html).toContain("No documents yet");
    expect(html).not.toContain("from the left");
    expect(html).not.toContain("0 documents");
  });

  it("asks before removing, and removes only once confirmed", () => {
    const onRemove = vi.fn();
    const render = () => {
      seen.index = 0;
      renderToStaticMarkup(<EnvelopeDocsCard envelopeId="e1" documents={documents} busy={false} onMove={() => undefined} onRemove={onRemove} />);
    };
    render();
    seen.row?.onRemove();
    expect(onRemove).not.toHaveBeenCalled();
    render();
    expect(seen.confirm).toMatchObject({ open: true, title: "Remove Loan?" });
    seen.confirm?.onConfirm();
    expect(onRemove).toHaveBeenCalledWith("d1");
  });

  it("carries the tint of what you have chosen", () => {
    seen.index = 0;
    const html = renderToStaticMarkup(<EnvelopeDocsCard envelopeId={null} documents={[]} busy={false} onMove={() => {}} onRemove={() => {}} />);
    expect(html).toContain('<div class="card-chosen">');
  });
});
