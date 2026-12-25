import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ canUpdate: false, canEditForms: false, flagged: false, metadata: null as unknown, name: "Mei Ling Tan" as string | null, email: null as string | null, companyLinked: false, companyHidden: false, proposal: null as null | { id: string; status: string; changes: null }, readsIntake: false }));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person" }) }));
vi.mock("@/lib/permissions/has-permission", () => ({
  hasPermission: async (_ctx: unknown, resource: string, action: string) =>
    resource === "companies" || resource === "contacts" ? true : resource === "connectors" ? action === "read" || (action === "update" && state.canUpdate) : resource === "forms" && action === "update" ? state.canEditForms : resource === "intake" && action === "read" ? state.readsIntake : false,
}));
vi.mock("@/server/connectors/find-connector-in-use", () => ({ findConnectorInUse: async () => ({ connector: null, needsDefault: false }) }));
vi.mock("@/server/forms/get-submission", () => ({
  getSubmission: async () => ({
    submission: { id: "cabcdef0123456789", answers: {}, metadata: state.metadata, hasUnresolvedAiWarning: state.flagged, respondentName: state.name, submittedAt: new Date("2026-12-01T02:00:00Z"), respondentEmail: state.email },
    form: { title: "ZZ Test form" },
    fields: [],
    removedFields: [],
    edited: { edited: new Set(), maybeEdited: false },
    companyName: null,
    links: {
      company: { id: state.companyHidden ? null : state.companyLinked ? "c1" : null, name: state.companyLinked && !state.companyHidden ? "ZZ UX TEST Company" : null, linked: state.companyLinked },
      contact: { id: null, name: null, linked: false },
    },
    reviewState: { status: "new", at: null, byId: null },
    tags: [],
    proposal: state.proposal,
    files: [],
    idNumbersMasked: false,
  }),
}));
vi.mock("@/server/forms/derive-response-status", () => ({ deriveResponseStatus: () => "New" }));
vi.mock("@/server/forms/given-company-name", () => ({ givenCompanyName: () => null }));
vi.mock("@/lib/workspace/load-user-names", () => ({ loadUserNames: async () => new Map() }));
vi.mock("@/server/forms/responses/list-response-history", () => ({ listResponseHistory: async () => ({ entries: [], cut: false }) }));
const runs = vi.hoisted(() => ({ list: [] as unknown[] }));
vi.mock("@/server/automations/list-response-runs", () => ({ listResponseRuns: async () => runs.list }));
vi.mock("@/server/automations/find-ai-review-automation", () => ({ findAiReviewAutomation: async () => null }));
vi.mock("./_components/RerunAiReviewButton", () => ({ RerunAiReviewButton: () => null }));
vi.mock("./_components/ResponseReviewCard", () => ({ ResponseReviewCard: () => null }));
vi.mock("./_components/ResponseDeleteButton", () => ({ ResponseDeleteButton: () => null }));
vi.mock("./_components/ResponseHistoryCard", () => ({ ResponseHistoryCard: () => null }));
vi.mock("./_components/ResponseAnswersCard", () => ({ ResponseAnswersCard: () => null }));
vi.mock("./_components/ResponseAttachmentsCard", () => ({ ResponseAttachmentsCard: () => null }));
vi.mock("./_components/ResolveAiWarningButton", () => ({ ResolveAiWarningButton: () => <button type="button">Resolve warning</button> }));
vi.mock("./_components/RevealResponseIdsButton", () => ({ RevealResponseIdsButton: () => null }));
vi.mock("@/components/ui/useToast", () => ({ useToast: () => ({ toast: () => {} }) }));
vi.mock("./actions/link-response-record-action", () => ({ linkResponseRecordAction: async () => ({ ok: true }) }));
vi.mock("@/app/(staff)/_shared/search-link-contacts-action", () => ({ searchLinkContactsAction: async () => ({ ok: true, rows: [] }) }));
vi.mock("@/app/(staff)/_shared/search-company-options-action", () => ({ searchCompanyOptionsAction: async () => [] }));
vi.mock("@/server/companies/list-company-options", () => ({ listCompanyOptions: async () => [{ value: "c2", label: "ZZ UX TEST Listed Company" }] }));
vi.mock("./_components/ResponseRecordCard", async (actual) => {
  const { ResponseRecordCard } = await actual<typeof import("./_components/ResponseRecordCard")>();
  return {
    ResponseRecordCard: (props: Parameters<typeof ResponseRecordCard>[0]) => (
      <>
        <ResponseRecordCard {...props} />
        <span>{"options:" + (props.companyOptions ?? []).map((option) => option.label).join(",")}</span>
      </>
    ),
  };
});

async function render() {
  return renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "f1", rid: "r1" }) }));
}

beforeEach(() => {
  state.canUpdate = false;
  state.canEditForms = false;
  state.flagged = false;
  state.metadata = null;
  runs.list = [];
  state.name = "Mei Ling Tan";
  state.email = null;
  state.companyLinked = false;
  state.companyHidden = false;
  state.proposal = null;
  state.readsIntake = false;
});

const REVIEW = { aiReview: { status: "completed", reviewRequired: true, severity: "high", summary: "The date looks wrong.", tags: ["date"], sections: [], warningSignature: "s1" } };

describe("form response page imported AI review", () => {
  it("shows the imported review in plain words, and the Resolve button for a person who can edit forms", async () => {
    state.flagged = true;
    state.metadata = REVIEW;
    state.canEditForms = true;
    const html = await render();
    expect(html).toContain("The date looks wrong.");
    expect(html).toContain("Needs a look");
    expect(html).toContain("Severity: High");
    expect(html).toContain("Resolve warning");
  });

  it("does not offer Resolve to a person who cannot edit forms, or when there is no warning", async () => {
    state.flagged = true;
    state.metadata = REVIEW;
    expect(await render()).not.toContain("Resolve warning");
    state.canEditForms = true;
    state.flagged = false;
    expect(await render()).not.toContain("Resolve warning");
  });

  it("lists the automation runs made for this response, and nothing when there are none", async () => {
    expect(await render()).not.toContain("Runs for this response");
    runs.list = [{ id: "run1", automationName: "ZZ UX TEST review", createdAt: new Date("2026-12-01T03:00:00Z"), outcome: { label: "Done" } }];
    const html = await render();
    expect(html).toContain("Runs for this response");
    expect(html).toContain("/automations/runs/run1");
  });

  it("shows no review card for a response without one", async () => {
    expect(await render()).not.toContain("old system");
  });
});

describe("form response page AI card setup link", () => {
  it("asks an administrator to set up the AI connector when the person can only read connectors", async () => {
    const html = await render();
    expect(html).toContain("Ask an administrator to set one up");
    expect(html).not.toContain("/setup/connectors");
  });

  it("links to connector setup when the person can update connectors", async () => {
    state.canUpdate = true;
    const html = await render();
    expect(html).toContain('href="/setup/connectors"');
  });
});

describe("form response page title and Back", () => {
  it("is the respondent's name, then email, then Unnamed respondent", async () => {
    state.email = "zz.uxtest@example.com";
    expect(await render()).toMatch(/<h1[^>]*>Mei Ling Tan</);
    state.name = "  ";
    expect(await render()).toMatch(/<h1[^>]*>zz\.uxtest@example\.com</);
    state.name = null;
    state.email = "";
    expect(await render()).toMatch(/<h1[^>]*>Unnamed respondent</);
  });

  it("goes back to the form's Responses tab", async () => {
    expect(await render()).toContain('href="/documents/forms/f1?tab=responses"');
  });
});

describe("form response page Record card (NF13)", () => {
  it("offers to link a company and a contact to a person who can edit forms", async () => {
    state.canEditForms = true;
    const html = await render();
    expect(html).toContain("Link company");
    expect(html).toContain("Link contact");
  });

  it("gives the company picker its first companies, only to a person who can edit forms", async () => {
    expect(await render()).not.toContain("ZZ UX TEST Listed Company");
    state.canEditForms = true;
    expect(await render()).toContain("options:ZZ UX TEST Listed Company");
  });

  it("shows the linked company, or that one is linked when the person may not view it", async () => {
    state.companyLinked = true;
    expect(await render()).toContain("ZZ UX TEST Company");
    state.companyHidden = true;
    expect(await render()).toContain("Linked (you can&#x27;t view this company)");
  });
});

describe("form response page intake button (LOOKS-2)", () => {
  it("opens the response's own intake item", async () => {
    state.proposal = { id: "zzproposal1", status: "PENDING", changes: null };
    state.readsIntake = true;
    const html = await render();
    expect(html).toContain("Open in intake");
    expect(html).toMatch(/href="\/documents\/intake\?[^"]*item=zzproposal1/);
    expect(html).not.toContain("Send to intake");
  });

  it("is not there without an item, or for a person who may not open the intake", async () => {
    state.readsIntake = true;
    expect(await render()).not.toMatch(/intake"|Open in intake|Send to intake/);
    state.readsIntake = false;
    state.proposal = { id: "zzproposal1", status: "PENDING", changes: null };
    expect(await render()).not.toContain("Open in intake");
  });
});
