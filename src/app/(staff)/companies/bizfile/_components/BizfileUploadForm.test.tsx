import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

let state: unknown = { status: "idle" };
vi.mock("react", async (importOriginal) => ({ ...(await importOriginal<typeof import("react")>()), useActionState: () => [state, vi.fn(), false] }));
vi.mock("../actions/upload-bizfile-action", () => ({ uploadBizfileAction: vi.fn() }));
vi.mock("../actions/review-for-existing-company-action", () => ({ reviewBizfileForExistingCompanyAction: vi.fn() }));

import { BizfileUploadForm } from "./BizfileUploadForm";

function render(): string {
  return renderToStaticMarkup(<BizfileUploadForm formRef={{ current: null }} hasCompany waitingFile={null} onWaiting={vi.fn()} canOpenSetup={false} />);
}

describe("BizfileUploadForm results for a new company", () => {
  it("offers the existing company when the UEN is already a company", () => {
    state = { status: "exists", documentId: "d1", companyId: "c1", companyName: "ZZ UX TEST Existing Pte. Ltd." };
    const html = render();
    expect(html).toContain("A company with this UEN already exists");
    expect(html).toContain('href="/companies/c1"');
  });
  it("points to the item that is already waiting instead of making a second", () => {
    state = { status: "waiting", documentId: "d1", proposalId: "p1" };
    const html = render();
    expect(html).toContain("already waiting for review");
    expect(html).toContain('href="/documents/intake?item=p1"');
  });
});
