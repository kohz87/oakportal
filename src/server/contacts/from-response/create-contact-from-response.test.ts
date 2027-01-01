import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const mocks = vi.hoisted(() => ({ load: vi.fn(), create: vi.fn(), link: vi.fn(), may: vi.fn() }));
vi.mock("./load-response-contact", () => ({ loadResponseContact: mocks.load }));
vi.mock("../create-contact", () => ({ createContact: mocks.create }));
vi.mock("@/server/forms/responses/link-response-record", () => ({ linkResponseRecord: mocks.link }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: mocks.may }));
vi.mock("@/lib/log/log-unexpected-error", () => ({ logUnexpectedError: vi.fn() }));
const { createContactFromResponse } = await import("./create-contact-from-response");

const ctx = {} as Ctx;
const found = { contact: { contactType: "INDIVIDUAL", idNumberMasked: "S••••567D", extras: { fullAddress: "1 ZZ Road" } }, linkedContactId: null, idNumber: "S1234567D" };
const typed = { contactType: "INDIVIDUAL", fullName: "ZZ Tan Mei", identificationType: "NRIC", details: [] };

describe("a contact made from a form submission", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.load.mockResolvedValue(found);
    mocks.create.mockResolvedValue({ id: "c1" });
    mocks.may.mockResolvedValue(true);
    mocks.link.mockResolvedValue({ changed: true });
  });

  it("takes the ID number and the address from the submission, and links the two", async () => {
    expect(await createContactFromResponse(ctx, "r1", typed)).toEqual({ id: "c1", linked: true });
    expect(mocks.create).toHaveBeenCalledWith(ctx, { ...typed, idNumber: "S1234567D", fullAddress: "1 ZZ Road" });
    expect(mocks.link).toHaveBeenCalledWith(ctx, { submissionId: "r1", contactId: "c1" });
  });

  it("keeps a number somebody typed, and takes nothing personal over to a company", async () => {
    await createContactFromResponse(ctx, "r1", { ...typed, idNumber: "ZZ1" });
    expect(mocks.create.mock.calls[0]![1]).toMatchObject({ idNumber: "ZZ1" });
    await createContactFromResponse(ctx, "r1", { ...typed, contactType: "CORPORATE" });
    expect(mocks.create.mock.calls[1]![1]).toEqual({ ...typed, contactType: "CORPORATE" });
  });

  it("makes no second contact for a submission that has one by now", async () => {
    mocks.load.mockResolvedValue({ ...found, linkedContactId: "c0" });
    await expect(createContactFromResponse(ctx, "r1", typed)).rejects.toThrow("linked to a contact by now");
    mocks.load.mockResolvedValue(null);
    await expect(createContactFromResponse(ctx, "r1", typed)).rejects.toThrow("no longer there");
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("says when the contact is saved but not linked", async () => {
    mocks.link.mockRejectedValue(new Error("zz"));
    expect(await createContactFromResponse(ctx, "r1", typed)).toEqual({ id: "c1", linked: false });
    mocks.may.mockResolvedValue(false);
    expect(await createContactFromResponse(ctx, "r1", typed)).toEqual({ id: "c1", linked: false });
  });
});
