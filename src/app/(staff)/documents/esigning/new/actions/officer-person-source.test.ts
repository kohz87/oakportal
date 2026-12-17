import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { getContact } from "@/server/contacts/get-contact";
import { officerPersonSource } from "./officer-person-source";

vi.mock("@/server/contacts/get-contact", () => ({ getContact: vi.fn() }));

type Record = Parameters<typeof officerPersonSource>[1][number];
const ctx = {} as Ctx;
const post = (id: string, role: string, extra: Partial<Record> = {}): Record => ({ id, name: "ZZ UX TEST Mei Ling", role, address: null, contactId: null, identificationType: "NRIC", ...extra });
const contact = (id: string, email: string) => ({ contact: { id, fullAddress: "ZZ UX TEST 1 Test Road" }, details: [{ detailType: "EMAIL", value: email, isPrimary: true }] });

describe("officerPersonSource", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getContact).mockResolvedValue(contact("k1", "mei@kopi.example") as never);
  });

  it("shows one person with all posts, the first in the usual order, and every officer id", async () => {
    const person = await officerPersonSource(ctx, [post("o1", "DIRECTOR"), post("o2", "MANAGING_DIRECTOR"), post("o3", "CEO")], false);
    expect(person.role).toBe("Director");
    expect(person.posts).toBe("Director, Managing director, CEO");
    expect(person.officerIds).toEqual(["o1", "o2", "o3"]);
    expect(person.contactId).toBeNull();
    expect(person.hasUnlinkedPost).toBe(false);
  });

  it("takes the contact and email from the post that has one, and flags the posts still to link", async () => {
    const person = await officerPersonSource(ctx, [post("o1", "DIRECTOR"), post("o2", "CEO", { contactId: "k1" })], true);
    expect(person.contactId).toBe("k1");
    expect(person.email).toBe("mei@kopi.example");
    expect(person.hasUnlinkedPost).toBe(true);
  });

  it("saves by default when one post is a new contact that is not a firm's office", async () => {
    const person = await officerPersonSource(ctx, [post("o1", "AUDITOR", { identificationType: null }), post("o2", "DIRECTOR", { identificationType: null })], false);
    expect(person.saveByDefault).toBe(true);
  });

  it("starts unticked when every post is an office often held by a firm, with no ID type", async () => {
    const person = await officerPersonSource(ctx, [post("o1", "AUDITOR", { identificationType: null })], false);
    expect(person.saveByDefault).toBe(false);
  });

  it("reads no email when contacts cannot be read, and says the contact is unavailable", async () => {
    const person = await officerPersonSource(ctx, [post("o1", "DIRECTOR", { contactId: "k1" })], false);
    expect(person.email).toBe("");
    expect(person.contactUnavailable).toBe(true);
    expect(getContact).not.toHaveBeenCalled();
  });
});
