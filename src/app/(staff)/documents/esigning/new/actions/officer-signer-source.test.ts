import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotFoundError } from "@/lib/errors";
import { getContact } from "@/server/contacts/get-contact";
import { officerSignerSource } from "./officer-signer-source";

vi.mock("@/server/contacts/get-contact", () => ({ getContact: vi.fn() }));
const officer = { id: "o1", name: "Mei Ling Tan", role: "DIRECTOR", address: null, contactId: null as string | null };
const read = (patch: Partial<typeof officer> & { identificationType?: string }, canRead = true) => officerSignerSource({} as never, { ...officer, ...patch }, canRead);

beforeEach(() => vi.clearAllMocks());

describe("officerSignerSource", () => {
  it("marks a company officer, and starts an ID-less auditor's box unticked", async () => {
    expect(await read({})).toMatchObject({ isCompany: false, saveByDefault: true, contactUnavailable: false });
    expect(await read({ name: "Kopi Audit PLC" })).toMatchObject({ isCompany: true });
    for (const role of ["AUDITOR", "LIQUIDATOR", "RECEIVER", "JUDICIAL_MANAGER"]) expect((await read({ role })).saveByDefault).toBe(false);
    expect((await read({ role: "AUDITOR", identificationType: "NRIC" })).saveByDefault).toBe(true);
  });

  it("keeps the box ticked for an auditor who already has a contact", async () => {
    vi.mocked(getContact).mockResolvedValue({ contact: { fullAddress: null }, details: [] } as never);
    expect(await read({ role: "AUDITOR", contactId: "c1" })).toMatchObject({ email: "", saveByDefault: true });
  });

  it("does not read a contact without contacts read, and says it is unavailable", async () => {
    expect(await read({ contactId: "c1" }, false)).toMatchObject({ contactId: "c1", email: "", contactUnavailable: true });
    expect(getContact).not.toHaveBeenCalled();
  });

  it("lists an officer whose contact is archived, without the contact", async () => {
    vi.mocked(getContact).mockRejectedValue(new NotFoundError("Contact not found."));
    expect(await read({ contactId: "c1" })).toMatchObject({ contactId: null, email: "", contactUnavailable: true });
  });

  it("passes any other failure on", async () => {
    vi.mocked(getContact).mockRejectedValue(new Error("database down"));
    await expect(read({ contactId: "c1" })).rejects.toThrow("database down");
  });
});
