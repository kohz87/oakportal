import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import type { CompanyView } from "./company-view";
import { TabBody } from "./TabBody";

// Each tab body is replaced by a marker, so the test shows which one TabBody picked.
vi.mock("./OverviewTab", () => ({ OverviewTab: () => <p>ZZ OVERVIEW MARKER</p> }));
vi.mock("./TasksTab", () => ({ TasksTab: () => <p>ZZ TASKS MARKER</p> }));
vi.mock("./ProfileTab", () => ({ ProfileTab: () => null }));
vi.mock("./ContactsTab", () => ({ ContactsTab: () => null }));
vi.mock("./ScreeningTab", () => ({ ScreeningTab: () => null }));
vi.mock("./ServicesTab", () => ({ ServicesTab: () => null }));
vi.mock("./ActivityTab", () => ({ ActivityTab: () => null }));
vi.mock("./DocumentsTab", () => ({ DocumentsTab: () => null }));
vi.mock("./BillingTab", () => ({ BillingTab: () => null }));
vi.mock("./SigningTab", () => ({ SigningTab: () => null }));
vi.mock("./documents/to-folder-view", () => ({ toFolderView: () => null }));

describe("TabBody", () => {
  it("renders the Tasks tab for tasks, and not the Overview", () => {
    const html = renderToStaticMarkup(
      <TabBody tab="tasks" companyId="c1" view={{ company: { name: "ZZ UX TEST Pte. Ltd." } } as unknown as CompanyView} ctx={{} as Ctx} show="open" />,
    );
    expect(html).toContain("ZZ TASKS MARKER");
    expect(html).not.toContain("ZZ OVERVIEW MARKER");
  });
});
