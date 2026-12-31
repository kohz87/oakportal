import { expect, it } from "vitest";
import { screenedPeople } from "./screened-people";

it("lists each officer in office and present shareholder once, with all they are and their contact, and whom a check covers", () => {
  const view: Parameters<typeof screenedPeople>[0] = {
    officers: [
      { personKey: "a", name: "ZZ Tan Mei", role: "DIRECTOR", isCurrent: true, contactId: null },
      { personKey: "b", name: "ZZ Gone", role: "SECRETARY", isCurrent: false, contactId: "c2" },
      { personKey: "e", name: "ZZ Secretary", role: "SECRETARY", isCurrent: true, contactId: "c3" },
    ],
    shareholders: [
      { personKey: "a", name: "ZZ Tan Mei", isCurrent: true, contactId: "c1" },
      { personKey: "d", name: "ZZ Holding Pte. Ltd.", isCurrent: true, contactId: null },
    ],
  };
  expect(screenedPeople(view)).toEqual([
    { key: "a", name: "ZZ Tan Mei", posts: "Director, Shareholder", contactId: "c1", isCovered: true },
    { key: "e", name: "ZZ Secretary", posts: "Secretary", contactId: "c3", isCovered: false },
    { key: "d", name: "ZZ Holding Pte. Ltd.", posts: "Shareholder", contactId: null, isCovered: true },
  ]);
});
