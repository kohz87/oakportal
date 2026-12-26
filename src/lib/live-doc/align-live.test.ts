import { describe, expect, it } from "vitest";
import { toLivePerson } from "./people/to-live-person";
import { alignLive } from "./align-live";
import type { LiveDocument } from "./live-document";

const LIST = "repeat.contacts";
const document = (phone: string): LiveDocument => ({
  doc: { type: "doc", content: [] },
  state: {
    v: 1, fields: {}, fieldOrder: [], sections: {}, sectionOrder: [], removedPeople: {},
    people: { [LIST]: [toLivePerson({ key: "contact:zz", idKey: null, fromContacts: true, values: { "contact.name": "ZZ Contact", "contact.phoneAfterEmail": phone } } as never)] },
  },
} as LiveDocument);

describe("alignLive", () => {
  it("takes a record's value that starts with a space for the same value", () => {
    expect(alignLive(document(" / +65 6000 0000"), document(" / +65 6000 0000"), {}).changed).toEqual([]);
  });

  it("still names a record's value that changed", () => {
    expect(alignLive(document(" / +65 6000 0001"), document(" / +65 6000 0000"), {}).changed).toEqual(["ZZ Contact: phoneAfterEmail"]);
  });
});
