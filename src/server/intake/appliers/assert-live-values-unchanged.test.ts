import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { assertLiveValuesUnchanged } from "./assert-live-values-unchanged";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import { loadLiveFieldValues } from "./load-live-field-values";

vi.mock("./load-live-field-values", () => ({ loadLiveFieldValues: vi.fn() }));

const ctx = {} as Ctx;
const proposal = { source: "FORM", companyId: null, contactId: "zz" } as ProposalForApply;
const field = (incomingValue: string) =>
  ({ id: "f", fieldKey: "contact.nationality", label: "Contact nationality", currentValue: "Malaysian", incomingValue }) as FieldForApply;

describe("the stale check when the record has changed since the item was made", () => {
  beforeEach(() => vi.mocked(loadLiveFieldValues).mockResolvedValue({ "contact.nationality": "Singaporean" }));

  it("allows a write of the value the record already holds", async () => {
    await expect(assertLiveValuesUnchanged(ctx, proposal, [field("Singaporean")])).resolves.toBeUndefined();
  });

  it("refuses a write of any other value", async () => {
    await expect(assertLiveValuesUnchanged(ctx, proposal, [field("Indonesian")])).rejects.toThrow("Contact nationality changed");
  });
});
