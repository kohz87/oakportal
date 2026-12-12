import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { StepDocuments } from "./StepDocuments";
import { StepFields } from "./StepFields";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("./FieldCanvas", () => ({ FieldCanvas: () => null }));
vi.mock("./use-delete-field", () => ({ useDeleteField: () => () => {} }));
vi.mock("./PageThumbs", () => ({ PageThumbs: () => null }));
vi.mock("@/components/ui", async (original) => ({ ...(await original<typeof import("@/components/ui")>()), useToast: () => ({ toast: () => {} }) }));
vi.mock("./CompanyPicker", () => ({ CompanyPicker: () => null }));
vi.mock("./DocumentSourcePanel", () => ({ DocumentSourcePanel: () => null }));
vi.mock("./EnvelopeDocsCard", () => ({ EnvelopeDocsCard: () => null }));

const NAMES = ["Kopi Lane Holdings board resolution 2025", "Kopi Lane Holdings board resolution 2026"];

const controls = (envelopeId: string | null, names: string[] = NAMES) =>
  ({
    state: {
      ...initialWizardState(null, null),
      envelopeId,
      title: "Lease pack",
      documents: names.map((name, index) => ({ envelopeDocumentId: "d" + index, name, pageCount: 1 })),
    },
    pickers: { companies: [], vault: [], generated: [], sharePointOn: false, senderMailed: true },
    busy: null,
    uploadFailures: [],
    problems: [],
  }) as never;

describe("the wizard's documents", () => {
  it("keeps the differing end of long names on the tabs and gives the full name", () => {
    const html = renderToStaticMarkup(<StepFields ctl={controls("e1")} />);
    for (const name of NAMES) expect(html).toContain('aria-label="' + name + '"');
    expect(html).toMatch(/>[^<]*…[^<]*2025[^<]*<\/button>/);
    expect(html).toMatch(/>[^<]*…[^<]*2026[^<]*<\/button>/);
    expect(html).toContain('<b class="esg-doc-name">' + NAMES[0] + "</b>");
  });

  it("numbers two documents with the same name for screen readers", () => {
    const html = renderToStaticMarkup(<StepFields ctl={controls("e1", ["Lease.pdf", "Lease.pdf"])} />);
    expect(html).toContain('aria-label="Lease.pdf (1)"');
    expect(html).toContain('aria-label="Lease.pdf (2)"');
  });

  it("takes no clicks while signature blocks are being placed", () => {
    const busy = (value: string | null) => renderToStaticMarkup(<StepFields ctl={{ ...(controls("e1") as object), busy: value } as never} />);
    expect(busy("auto")).toContain('inert=""');
    expect(busy("auto")).toContain("Placing…");
    expect(busy(null)).not.toContain('inert=""');
  });

  it("lets the title be typed before the draft exists and edited once it does", () => {
    const html = renderToStaticMarkup(<StepDocuments ctl={controls("e1")} />);
    expect(html).toContain("Envelope title");
    expect(html).toContain('value="Lease pack"');
    expect(renderToStaticMarkup(<StepDocuments ctl={controls(null)} />)).toContain("Envelope title");
  });
});
