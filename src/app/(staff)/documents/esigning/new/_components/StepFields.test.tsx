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
  it("gives each tab the whole document name, for the CSS to cut with an ellipsis", () => {
    const html = renderToStaticMarkup(<StepFields ctl={controls("e1")} />);
    for (const name of NAMES) expect(html).toContain('aria-label="' + name + ', No signature field yet"');
    for (const name of NAMES) expect(html).toContain('<span class="doc-tab-label">' + name + "</span>");
    expect(html).not.toContain("…");
    expect(html).toContain('<b class="esg-view-name">' + NAMES[0] + "</b>");
  });

  it("numbers two documents with the same name for screen readers", () => {
    const html = renderToStaticMarkup(<StepFields ctl={controls("e1", ["Lease.pdf", "Lease.pdf"])} />);
    expect(html).toContain('aria-label="Lease.pdf (1), No signature field yet"');
    expect(html).toContain('aria-label="Lease.pdf (2), No signature field yet"');
  });

  it("warns on every tab while no signature field is placed", () => {
    const html = renderToStaticMarkup(<StepFields ctl={controls("e1")} />);
    expect(html.match(/is-todo">No signature field yet/g)).toHaveLength(2);
    expect(html).toContain('role="tabpanel" aria-labelledby="doc-tab-d0"');
  });

  it("shows the document card and Auto-place in the right column, with no toolbar between the tabs and the page", () => {
    const html = renderToStaticMarkup(<StepFields ctl={controls("e1")} />);
    const [page, side] = html.split("<aside");
    expect(page).not.toContain("Full screen");
    expect(page).not.toContain("Undo");
    expect(page).not.toContain("Zoom out");
    expect(side).toContain("Full screen");
    expect(side).toContain("Zoom out");
    expect(side).toContain("Auto-place signature block");
    expect(side).toContain(">Stop</button>");
  });

  it("announces the wait from outside the step, which is inert while auto-place runs", () => {
    const html = renderToStaticMarkup(<StepFields ctl={{ ...(controls("e1") as object), busy: "auto" } as never} />);
    const region = '<p class="sr-only" role="status">Placing the signature fields. With an AI connector this can take a minute.</p>';
    expect(html).toContain(region);
    expect(html.indexOf(region)).toBeLessThan(html.indexOf('inert=""'));
    // The same line is shown in the card.
    expect(html).toContain('<p class="foot-note">Placing the signature fields.');
  });

  it("keeps its screen-reader lines clipped out of sight", () => {
    const html = renderToStaticMarkup(<StepFields ctl={controls("e1")} />);
    expect(html.match(/class="sr-only" role="status"/g)).toHaveLength(2);
    expect(html).not.toContain("esg-sr-only");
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

describe("the lines of step 3 that come and go", () => {
  it("are outside the tools card, which sits above the page on an upright tablet", () => {
    const field = (key: string) => ({ key, documentId: "d0", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.05 }, required: true, label: "" });
    const base = controls("e1") as unknown as { state: object };
    const signer = { id: "a", name: "ZZ UX TEST Person", role: "", email: "", address: "", contactId: null, officerId: null, group: "A" };
    const ctl = { ...base, state: { ...base.state, signers: [signer], fields: [field("1"), field("2")] }, problems: [{ code: "EMAIL_MISSING", message: "ZZ UX TEST Person needs an email." }] } as never;
    const html = renderToStaticMarkup(<StepFields ctl={ctl} />);
    const tools = /<section[^>]*class="card esg-tools-card"[\s\S]*?<\/section>/.exec(html)?.[0] ?? "";
    const notes = /<section class="card esg-field-notes"[\s\S]*?<\/section>/.exec(html)?.[0] ?? "";
    expect(tools).toContain("Place fields");
    for (const line of ["some fields overlap", "ZZ UX TEST Person needs an email."]) {
      expect(notes).toContain(line);
      expect(tools).not.toContain(line);
    }
  });
});
