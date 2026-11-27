import { describe, expect, it } from "vitest";
import { addDraftLine } from "./add-draft-line";
import { computeLiveTotals } from "./compute-live-totals";
import { draftFromView } from "./draft-from-view";
import { draftToPayload } from "./draft-to-payload";
import { removeDraftLine } from "./remove-draft-line";
import { updateDraftLine } from "./update-draft-line";
import type { FinancialView } from "@/server/vault/financial/financial-types";

const VIEW: FinancialView = {
  documentId: "doc1",
  kind: "BILL",
  reviewStatus: "IN_REVIEW",
  vendorName: "Harbourline Logistics Pte. Ltd.",
  documentNumber: "HL-2026-0412",
  documentDate: "2026-11-03",
  dueDate: null,
  currency: "SGD",
  subtotalCents: "7750",
  taxCents: "698",
  totalCents: "8448",
  flags: [],
  lines: [
    { id: "l1", position: 1, description: "Pallet hire", quantity: "3", unitPriceCents: "1250", amountCents: "3750" },
    { id: "l2", position: 2, description: "Fuel surcharge", quantity: "1", unitPriceCents: "4000", amountCents: "4000" },
  ],
  model: null,
  approvedByName: null,
  approvedAt: null,
  updatedAt: "2026-11-04T01:02:03.000Z",
};

describe("review draft", () => {
  it("starts from the stored reading in money text", () => {
    const draft = draftFromView(VIEW);
    expect(draft.subtotal).toBe("77.50");
    expect(draft.lines[0]?.unitPrice).toBe("12.50");
    expect(draft.lines.map((line) => line.description)).toEqual(["Pallet hire", "Fuel surcharge"]);
    expect(draftFromView(null).lines).toEqual([]);
  });

  it("sends blank optional fields as null and drops lines with nothing typed", () => {
    const withBlank = addDraftLine(draftFromView(VIEW));
    const payload = draftToPayload("doc1", withBlank);
    expect(payload.dueDate).toBeNull();
    expect(payload.lines).toHaveLength(2);
    expect(payload.lines?.[0]).toEqual({ id: "l1", description: "Pallet hire", quantity: "3", unitPrice: "12.50", amount: "37.50" });
  });

  it("adds, edits and removes lines by key", () => {
    const start = draftFromView(VIEW);
    const added = addDraftLine(start);
    expect(added.lines).toHaveLength(3);
    const key = start.lines[0]!.key;
    const edited = updateDraftLine(added, key, { amount: "40.00" });
    expect(edited.lines[0]?.amount).toBe("40.00");
    const removed = removeDraftLine(edited, key);
    expect(removed.lines.map((line) => line.key)).not.toContain(key);
  });

  it("computes live totals and the same findings as the server", () => {
    const start = draftFromView(VIEW);
    const draft = updateDraftLine(start, start.lines[0]!.key, { amount: "40.00" });
    const totals = computeLiveTotals(draft);
    expect(totals.linesCents).toBe(BigInt(8000));
    expect(totals.flags.map((flag) => flag.code).sort()).toEqual(["LINES_NOT_SUBTOTAL", "LINE_AMOUNT_MISMATCH"]);
    expect(totals.lines[0]?.expectedCents).toBe(BigInt(3750));
  });
});
