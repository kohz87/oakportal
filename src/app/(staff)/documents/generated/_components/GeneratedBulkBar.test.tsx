import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ToastContext } from "@/components/ui/ToastContext";
import { GeneratedBulkBar } from "./GeneratedBulkBar";
import type { GeneratedRow } from "./GeneratedTable";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => undefined }), unstable_rethrow: () => undefined }));

const TOAST = { toast: () => undefined };
const NOOP = () => undefined;
const DRAFT: GeneratedRow = {
  id: "a",
  title: "ZZ UX TEST a",
  status: "DRAFT",
  companyName: "ZZ UX TEST Holdings Pte Ltd",
  templateName: "",
  createdByName: "ZZ UX TEST Reviewer",
  signedAt: null,
  updatedAt: new Date("2026-12-01T02:00:00Z"),
};
const ARCHIVED: GeneratedRow = { ...DRAFT, id: "b", title: "ZZ UX TEST b", status: "ARCHIVED" };
const FINAL: GeneratedRow = { ...DRAFT, id: "c", title: "ZZ UX TEST c", status: "FINALIZED" };

describe("GeneratedBulkBar", () => {
  it("offers no Unarchive for drafts only", () => {
    const html = renderToStaticMarkup(
      <ToastContext.Provider value={TOAST}>
        <GeneratedBulkBar rows={[DRAFT, { ...DRAFT, id: "x" }]} canCreate canUpdate canDelete canSend onDone={NOOP} onClear={NOOP} />
      </ToastContext.Provider>,
    );
    expect(html).toContain(">Archive<");
    expect(html).toContain(">Finalise<");
    expect(html).not.toContain(">Unarchive<");
  });

  it("offers no Finalise or Archive for archived documents only", () => {
    const html = renderToStaticMarkup(
      <ToastContext.Provider value={TOAST}>
        <GeneratedBulkBar rows={[ARCHIVED]} canCreate canUpdate canDelete canSend onDone={NOOP} onClear={NOOP} />
      </ToastContext.Provider>,
    );
    expect(html).not.toContain(">Finalise<");
    expect(html).not.toContain(">Archive<");
    expect(html).toContain(">Unarchive<");
  });

  it("offers no Delete when the person may not delete", () => {
    const without = renderToStaticMarkup(
      <ToastContext.Provider value={TOAST}>
        <GeneratedBulkBar rows={[DRAFT]} canCreate canUpdate canDelete={false} canSend onDone={NOOP} onClear={NOOP} />
      </ToastContext.Provider>,
    );
    const withIt = renderToStaticMarkup(
      <ToastContext.Provider value={TOAST}>
        <GeneratedBulkBar rows={[DRAFT]} canCreate canUpdate canDelete canSend onDone={NOOP} onClear={NOOP} />
      </ToastContext.Provider>,
    );
    expect(without).not.toContain(">Delete<");
    expect(withIt).toContain(">Delete<");
  });

  it("always offers Download and Clear for the ticked documents", () => {
    const html = renderToStaticMarkup(
      <ToastContext.Provider value={TOAST}>
        <GeneratedBulkBar rows={[FINAL]} canCreate canUpdate canDelete canSend onDone={NOOP} onClear={NOOP} />
      </ToastContext.Provider>,
    );
    expect(html).toContain(">Download<");
    expect(html).toContain(">Clear<");
    expect(html).toContain("1 selected");
  });

  it("shows nothing while nothing is ticked", () => {
    const html = renderToStaticMarkup(
      <ToastContext.Provider value={TOAST}>
        <GeneratedBulkBar rows={[]} canCreate canUpdate canDelete canSend onDone={NOOP} onClear={NOOP} />
      </ToastContext.Provider>,
    );
    expect(html).not.toContain("selected");
  });
});
