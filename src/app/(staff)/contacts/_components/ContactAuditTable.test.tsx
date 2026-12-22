import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContactAuditTable } from "./ContactAuditTable";

describe("ContactAuditTable", () => {
  it("sorts by When, What happened, Who and Through, but not by Action (its order does not follow the word shown)", () => {
    const html = renderToStaticMarkup(<ContactAuditTable rows={[]} sort={{ current: undefined, baseHref: "/contacts/c1/audit", presorted: true }} />);
    expect(html).toContain("sort=when");
    expect(html).toContain("sort=actor");
    expect(html).not.toContain("sort=action");
    expect(html).toContain("Action");
  });
});
