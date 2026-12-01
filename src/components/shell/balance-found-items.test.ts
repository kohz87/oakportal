import { describe, expect, it } from "vitest";
import { balanceFoundItems } from "./balance-found-items";

const item = (id: string) => ({ id, label: id, href: "/" + id });
const ids = (items: { id: string }[]) => items.map((i) => i.id);

describe("balanceFoundItems", () => {
  it("shares the room between the kinds so a later kind is not crowded out", () => {
    const found = [item("company-1"), item("company-2"), item("company-3"), item("contact-1"), item("contact-2"), item("form-1"), item("vault-1")];
    expect(ids(balanceFoundItems(found, 5))).toEqual(["company-1", "company-2", "contact-1", "form-1", "vault-1"]);
  });
  it("keeps everything when it fits, in the order given", () => {
    const found = [item("company-1"), item("contact-1"), item("company-2")];
    expect(ids(balanceFoundItems(found, 12))).toEqual(["company-1", "company-2", "contact-1"]);
  });
  it("gives nothing when there is no room", () => {
    expect(balanceFoundItems([item("company-1")], 0)).toEqual([]);
  });
});
