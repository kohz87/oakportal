import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }) }));
vi.mock("../actions/accept-and-apply-action", () => ({ acceptAndApplyAction: vi.fn() }));
vi.mock("../actions/reject-proposal-action", () => ({ rejectProposalAction: vi.fn() }));
vi.mock("../actions/decide-field-action", () => ({ decideFieldAction: vi.fn() }));
vi.mock("../actions/edit-field-action", () => ({ editFieldAction: vi.fn() }));
vi.mock("@/components/score/HandToScoreSlot", () => ({ HandToScoreSlot: () => null }));
vi.mock("@/components/score/ScoreWorkingSlot", () => ({ ScoreWorkingSlot: () => null }));
vi.mock("./IntakeLinkRecord", () => ({ IntakeLinkRecord: () => null }));
vi.mock("./IntakeAgentActions", () => ({ IntakeAgentActions: () => null }));

import type { IntakeItemView } from "@/server/intake/get-intake-item";
import { IntakeDetail } from "./IntakeDetail";

function item(kind: IntakeItemView["kind"]): IntakeItemView {
  const field = (key: string, label: string, value: unknown): IntakeItemView["fields"][number] => ({
    id: key,
    fieldKey: key,
    label,
    currentValue: null,
    incomingValue: value,
    decision: "PENDING",
    filledByAutomation: false,
  });
  return {
    id: "p1",
    kind,
    title: "New company from BizFile: ZZ UX TEST Holdings Pte. Ltd. (209912345Z)",
    sourceName: "BizFile extraction",
    linkedByAutomation: null,
    resource: "companies",
    status: "PENDING",
    createdAt: new Date("2026-12-18T00:00:00Z"),
    companyId: null,
    contactId: null,
    companyName: null,
    contactName: null,
    needsCompany: false,
    needsContact: false,
    note: null,
    flags: [],
    fields: [
      field("newCompany.name", "Company name", "ZZ UX TEST Holdings Pte. Ltd."),
      field("newCompany.uen", "UEN", "209912345Z"),
      field("newCompany.entityType", "Entity type", "PRIVATE_LIMITED"),
    ],
    summary: [],
    about: null,
    lines: [],
    canApprove: true,
  };
}

describe("IntakeDetail for a new company read from a BizFile", () => {
  it("shows every detail accepted, with one Create company action and no field-by-field Accept", () => {
    const html = renderToStaticMarkup(<IntakeDetail item={item("BIZFILE")} canCreateCompany />);
    expect(html).toContain("Create company");
    expect(html).toContain("3 of 3 details will be used");
    expect(html).not.toContain("need your Accept");
    expect(html).not.toContain("Apply accepted changes");
    expect(html).toContain("Discard");
  });
  it("shows only what was read (no Now column) and lets the details be edited, but not the UEN", () => {
    const html = renderToStaticMarkup(<IntakeDetail item={item("BIZFILE")} canCreateCompany />);
    expect(html).not.toContain("<span>Now</span>");
    expect(html).toContain("Read from the BizFile");
    expect(html).toContain('aria-label="Edit Company name"');
    expect(html).toContain('aria-label="Edit Entity type"');
    expect(html).not.toContain('aria-label="Edit UEN"');
  });
  it("hides Create company and Edit from a person who may not add companies, and says why", () => {
    const html = renderToStaticMarkup(<IntakeDetail item={item("BIZFILE")} canCreateCompany={false} />);
    expect(html).not.toContain("Create company");
    expect(html).not.toContain('aria-label="Edit ');
    expect(html).toContain("Only people who may add companies can create it.");
  });
  it("leaves an agent's new company field by field, with no Edit", () => {
    const html = renderToStaticMarkup(<IntakeDetail item={item("AGENT")} canCreateCompany />);
    expect(html).toContain("need your Accept");
    expect(html).not.toContain("Create company");
    expect(html).not.toContain('aria-label="Edit ');
    expect(html).not.toContain("Read from the BizFile");
  });
});

describe("IntakeDetail for a field an automation filled in", () => {
  it("says so, offers no decision on it and does not count it", () => {
    const base = item("FORM");
    const change = (key: string, extra: Partial<IntakeItemView["fields"][number]>): IntakeItemView["fields"][number] => ({ ...base.fields[0]!, id: key, fieldKey: key, ...extra });
    const fields = [change("contact.nationality", { decision: "ACCEPTED", filledByAutomation: true }), change("contact.fullAddress", {})];
    const html = renderToStaticMarkup(<IntakeDetail item={{ ...base, fields }} />);
    expect(html).toContain("Filled in by the automation");
    expect(html).toContain("1 of 1 changes accepted");
  });
});

describe("IntakeDetail for an agent's proposal", () => {
  const line = (label: string, text: string, href: string | null = null) => ({ label, parts: [{ text, href }] });
  const agent = (over: Partial<IntakeItemView>): IntakeItemView => ({ ...item("AGENT"), title: "New task: Hold the FY2025 AGM", resource: "tasks", sourceName: "Score", fields: [], ...over });

  it("shows its rows with links to the records, and text exactly as it was written", () => {
    const lines = [line("Company", "ZZ UX TEST Pte. Ltd.", "/companies/c1"), line("Priority", "Medium"), line("Description", "<b>Now</b> [x](javascript:alert(1))")];
    const html = renderToStaticMarkup(<IntakeDetail item={agent({ lines, about: { text: "ZZ UX TEST Pte. Ltd.", href: "/companies/c1" }, summary: [{ label: "Op", value: "createTask" }] })} />);
    expect(html).toContain('<a href="/companies/c1">ZZ UX TEST Pte. Ltd.</a>');
    expect(html).toContain("&lt;b&gt;Now&lt;/b&gt; [x](javascript:alert(1))");
    expect(html).not.toContain('href="javascript');
    expect(html).not.toContain("createTask");
  });
  it("shows what the field rows do not say under them", () => {
    const html = renderToStaticMarkup(<IntakeDetail item={agent({ fields: item("AGENT").fields, lines: [line("Why they match", "Same email")] })} />);
    expect(html).toContain("About this proposal");
    expect(html).toContain("Same email");
    expect(html).toContain("Company name");
  });
});
