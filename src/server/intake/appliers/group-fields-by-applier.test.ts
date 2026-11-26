import { describe, expect, it, vi } from "vitest";

// The appliers import the services, which open a database client. Grouping needs none of it.
vi.mock("@/lib/db/client", () => ({ db: {} }));
import { groupFieldsByApplier } from "./group-fields-by-applier";

const field = (id: string, fieldKey: string) => ({ id, fieldKey, incomingValue: "x" });

describe("groupFieldsByApplier", () => {
  it("groups company, address, contact and ID number fields under their own appliers", () => {
    const { groups, unclaimed } = groupFieldsByApplier([
      field("1", "company.name"),
      field("2", "company.registeredAddress"),
      field("3", "contact.idNumber"),
      field("4", "company.status"),
    ]);
    expect(unclaimed).toEqual([]);
    const byId = Object.fromEntries(groups.map((group) => [group.applier.id, group.fields.map((f) => f.id)]));
    expect(byId).toEqual({
      "company-profile": ["1", "4"],
      "company-address": ["2"],
      "contact-id-number": ["3"],
    });
  });

  it("claims the document list of an agent's document request", () => {
    const { groups } = groupFieldsByApplier([field("5", "vault.request.items")]);
    expect(groups.map((group) => group.applier.id)).toEqual(["document-request"]);
  });

  it("returns fields no applier writes as unclaimed, so they are refused", () => {
    const { groups, unclaimed } = groupFieldsByApplier([field("9", "calendar.dueDate"), field("8", "company.uen")]);
    expect(groups).toEqual([]);
    expect(unclaimed.map((f) => f.id)).toEqual(["9", "8"]);
  });
});
