import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CompleteStageForm } from "./CompleteStageForm";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../../actions/complete-task-stage-action", () => ({ completeTaskStageAction: vi.fn() }));

describe("CompleteStageForm on a Generate Document stage", () => {
  it("uses short option text and explains below the select when the company has no documents", () => {
    const html = renderToStaticMarkup(<CompleteStageForm stageId="s1" outcome="GENERATED_DOCUMENT" companies={null} documents={[]} />);
    expect(html).toContain(">None yet<");
    expect(html).not.toContain("No generated documents for this company yet</option>");
    expect(html).toContain("No generated documents for this company yet.");
  });
  it("links to generate one when the person may", () => {
    const html = renderToStaticMarkup(<CompleteStageForm stageId="s1" outcome="GENERATED_DOCUMENT" companies={null} documents={[]} generateHref="/documents/generate?companyId=c1" />);
    expect(html).toContain('href="/documents/generate?companyId=c1"');
    expect(html).toContain("then come back to link it");
  });
});

describe("CompleteStageForm on an E-signing stage", () => {
  it("offers a picker of the company's envelopes", () => {
    const html = renderToStaticMarkup(<CompleteStageForm stageId="s1" outcome="ESIGNING_ENVELOPE" companies={null} envelopes={[{ value: "e1", label: "Loan agreement · Sent" }]} />);
    expect(html).toContain("E-signing envelope");
    expect(html).not.toContain("E-signing envelope ID");
    expect(html).toContain("Choose an envelope");
    expect(html).toContain("Loan agreement · Sent");
  });
  it("points to a new envelope when the company has none", () => {
    const html = renderToStaticMarkup(<CompleteStageForm stageId="s1" outcome="ESIGNING_ENVELOPE" companies={null} envelopes={[]} />);
    expect(html).toContain("No envelopes for this company yet");
    expect(html).toContain("This company has no envelopes yet.");
    expect(html).not.toContain("Start an envelope");
  });
  it("links to start an envelope for the task company when the person may create one", () => {
    const html = renderToStaticMarkup(<CompleteStageForm stageId="s1" outcome="ESIGNING_ENVELOPE" companies={null} envelopes={[]} envelopeStartHref="/documents/esigning/new?company=c1" />);
    expect(html).toContain('href="/documents/esigning/new?company=c1"');
    expect(html).toContain("Start an envelope");
  });
  it("asks for the typed ID, and says why, only when the list could not load", () => {
    const html = renderToStaticMarkup(<CompleteStageForm stageId="s1" outcome="ESIGNING_ENVELOPE" companies={null} envelopes={null} envelopeTypedReason="error" />);
    expect(html).toContain("E-signing envelope ID");
    expect(html).toContain("could not be loaded");
    expect(renderToStaticMarkup(<CompleteStageForm stageId="s1" outcome="ESIGNING_ENVELOPE" companies={null} envelopes={null} envelopeTypedReason="no-access" />)).not.toContain("page address");
  });
});
