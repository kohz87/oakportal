import { describe, expect, it } from "vitest";
import { pagerHref } from "@/components/ui/pager-href";
import { communicationPagerHref } from "./communication-pager-href";

describe("communicationPagerHref", () => {
  it("keeps the filters, the sort and the other table's page", () => {
    const base = communicationPagerHref({ companyId: "c1", direction: "INBOUND" }, { key: "when", dir: "desc" }, { param: "logPage", page: 3 });
    expect(pagerHref(base, 2, "emailPage")).toBe("/communication?company=c1&direction=INBOUND&sort=when&dir=desc&logPage=3&emailPage=2");
  });
  it("leaves out the other table's page when it is the first", () => {
    const base = communicationPagerHref({}, undefined, { param: "emailPage", page: 1 });
    expect(pagerHref(base, 2, "logPage")).toBe("/communication?logPage=2");
  });
  it("drops the page of the table being paged when going back to page 1", () => {
    const base = communicationPagerHref({}, undefined, { param: "emailPage", page: 4 });
    expect(pagerHref(base, 1, "logPage")).toBe("/communication?emailPage=4");
  });
});
