import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CommunicationLogCard } from "./CommunicationLogCard";

const state = vi.hoisted(() => ({ total: 3 }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => false }));
vi.mock("../_lib/load-logged-communications", () => ({
  loadLoggedCommunications: async () => ({ rows: [{ id: "a" }, { id: "b" }, { id: "c" }], canLinkCompanies: true, canEdit: false, canRemove: false, total: state.total, page: 1 }),
}));
vi.mock("./LoggedCommunicationTable", () => ({ LoggedCommunicationTable: () => null }));
vi.mock("./LogCommunicationButton", () => ({ LogCommunicationButton: () => null }));

describe("the calls, meetings and notes card", () => {
  it("says when there are more entries than it shows, and links to all of them", async () => {
    state.total = 130;
    const html = renderToStaticMarkup(await CommunicationLogCard({ ctx: {} as never, companyId: "c1", subtitle: "Logged" }));
    expect(html).toContain("Showing the newest 3 of 130");
    expect(html).toContain('href="/communication?company=c1"');
  });
  it("does not promise a link to all of them on a contact page, whose companies Communication cannot filter at once", async () => {
    state.total = 130;
    const html = renderToStaticMarkup(await CommunicationLogCard({ ctx: {} as never, companyIds: ["c1", "c2"], subtitle: "Logged" }));
    expect(html).toContain("Showing the newest 3 of 130");
    expect(html).not.toContain("See them all");
    expect(html).not.toContain('href="/communication"');
  });
  it("says nothing when every entry is shown", async () => {
    state.total = 3;
    const html = renderToStaticMarkup(await CommunicationLogCard({ ctx: {} as never, companyId: "c1", subtitle: "Logged" }));
    expect(html).not.toContain("Showing the newest");
  });
});
