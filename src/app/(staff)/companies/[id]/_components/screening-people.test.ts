import { expect, it } from "vitest";
import type { CompanyView } from "./company-view";
import { screeningPeople } from "./screening-people";

it("lists each officer in office and present shareholder once, with all they are and their contact", () => {
  const view = {
    officers: [
      { personKey: "a", name: "ZZ Tan Mei", role: "DIRECTOR", isCurrent: true, contactId: null },
      { personKey: "b", name: "ZZ Gone", role: "SECRETARY", isCurrent: false, contactId: "c2" },
    ],
    shareholders: [
      { personKey: "a", name: "ZZ Tan Mei", isCurrent: true, contactId: "c1" },
      { personKey: "d", name: "ZZ Holding Pte. Ltd.", isCurrent: true, contactId: null },
    ],
  } as unknown as CompanyView;
  expect(screeningPeople(view)).toEqual([
    { key: "a", name: "ZZ Tan Mei", posts: "Director, Shareholder", contactId: "c1" },
    { key: "d", name: "ZZ Holding Pte. Ltd.", posts: "Shareholder", contactId: null },
  ]);
});
