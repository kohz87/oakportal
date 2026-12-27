import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DraftWorkflowDesk } from "./DraftWorkflowDesk";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/components/ui/useToast", () => ({ useToast: () => ({ toast: () => {} }) }));
vi.mock("../_lib/use-batch-envelopes", () => ({ useBatchEnvelopes: () => ({ busy: false, rows: {}, make: async () => ({}) }) }));
vi.mock("../../generated/[id]/actions/finalise-generated-action", () => ({ finaliseGeneratedAction: async () => ({ ok: true }) }));

const ROW = { id: "g1", title: "ZZ UX TEST Paper", status: "FINALIZED" as const, companyId: "c1", companyName: "ZZ Co", toDo: 0, envelopeId: null, isHalf: false };
const render = (more: object, batchId: string | null) => renderToStaticMarkup(<DraftWorkflowDesk documentId="g1" documents={[{ ...ROW, ...more }]} batchId={batchId} canSend>{null}</DraftWorkflowDesk>);

describe("the envelope of a made document", () => {
  // Regression (S5): for another person, or with a document of the batch in the recycle bin (no batchId), it began a second envelope in e-signing.
  it("goes to the half-made one when this person cannot go on with the batch", () => {
    const html = render({ envelopeId: "e1", isHalf: true }, null);
    expect(html).toMatch(/href="[^"]*envelope=e1[^"]*"[^>]*>Finish the envelope</);
    expect(html).not.toContain("esigning/new?generated=");
  });

  it("goes on with the batch where that is possible, and is new only for a document in no envelope", () => {
    expect(render({ envelopeId: "e1", isHalf: true }, "b1")).toContain("Create envelope in e-signing</button>");
    expect(render({ envelopeId: "e1" }, null)).toContain("Open the envelope");
    expect(render({}, null)).toContain("esigning/new?generated=g1");
  });
});
