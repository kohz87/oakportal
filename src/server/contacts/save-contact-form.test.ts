import { describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({ transaction: vi.fn() }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ $transaction: mocks.transaction }) }));
vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: vi.fn() }));
vi.mock("@/lib/audit/write-audit", () => ({ writeAudit: vi.fn() }));

import { saveContactForm } from "./save-contact-form";

const ctx = { userId: "u1", workspaceId: "w1", roleId: "r1", actor: "person", channel: "portal" } as unknown as Ctx;
const refusal = async (contact: unknown) => {
  try {
    await saveContactForm(ctx, { contact });
  } catch (error) {
    return error as ValidationError;
  }
  throw new Error("expected the save to be refused");
};

describe("saveContactForm checks the ID number on the edit form", () => {
  it("flags a wrong NRIC at once, even while another field is also wrong, and saves nothing", async () => {
    const error = await refusal({ contactId: "c1", fullName: "", identificationType: "NRIC", idNumber: "S1234567Z" });
    expect(error).toBeInstanceOf(ValidationError);
    expect(error.fieldErrors.idNumber?.[0]).toContain("NRIC does not look right");
    expect(error.fieldErrors.fullName).toBeDefined();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
  it("names the number's problem once, not twice", async () => {
    const error = await refusal({ contactId: "c1", identificationType: "FIN", idNumber: "ABC" });
    expect(error.fieldErrors.idNumber).toHaveLength(1);
  });
});
