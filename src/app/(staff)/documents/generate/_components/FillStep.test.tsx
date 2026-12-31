import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { FillStep } from "./FillStep";

vi.mock("./SetupDesk", () => ({ SetupDesk: () => null }));
vi.mock("./SetupNotices", () => ({ SetupNotices: () => null }));
vi.mock("./SetupAgreementCard", () => ({ SetupAgreementCard: () => null }));

it("a document whose section is missing is not Complete, and neither is its company", () => {
  const page = (problems: object[]) => {
    const live = { doc: { type: "doc", content: [] }, state: { fields: {}, fieldOrder: [], values: {}, sections: {}, sectionOrder: [], people: {}, removedPeople: {} } };
    const company = { problems, documents: ["a", "b"].map((templateId) => ({ templateId, specs: [], live })), specs: [], lists: [], source: null, versions: {}, agreements: {}, stamp: "" };
    const props = { at: { companyId: "c", templateId: "a" }, onAt: vi.fn(), state: { templateIds: ["a", "b"], companyIds: ["c", "d"], own: {}, masterValues: {} }, latest: { current: null }, change: vi.fn(), documents: { companies: { c: company }, viewOf: () => ({ view: "seen" }), hasFailed: () => false, error: null, stale: false, loading: null, retry: vi.fn() }, templateName: (id: string) => "ZZ " + id, companyName: (id: string) => "ZZ Co " + id, userId: "u", busy: false };
    return renderToStaticMarkup(<FillStep {...(props as unknown as ComponentProps<typeof FillStep>)} />);
  };
  // Each document of the company on the screen says its state twice (for the eye and for a screen reader), the company twice (its line and its title). The other company is folded.
  expect(page([]).match(/Complete/g)).toHaveLength(6);
  expect(page([])).not.toContain("Cannot be made yet");
  const html = page([{ templateId: "b", message: "ZZ b cannot be made: its section “ZZ Foot” is in the recycle bin." }]);
  expect(html.match(/Complete/g)).toHaveLength(2);
  expect(html.match(/Cannot be made yet/g)).toHaveLength(2);
  // Nor does it get a number to fill in: nothing filled in here completes it.
  expect(html).not.toContain("to fill in");
  // A question that is still open is not such a reason: its box says so.
  expect(page([{ templateId: "b", key: "meeting.date", message: "ZZ" }])).not.toContain("Cannot be made yet");
});
