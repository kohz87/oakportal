import { describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";

// The staff notice's PDF names the linked company. Company names are read only with companies:read (NF13), so the job must hold it.
const seen = vi.hoisted(() => ({ ctx: null as unknown }));

vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ form: { findFirst: async () => ({ id: "f1", title: "ZZ UX TEST Form", settings: null }) } }) }));
vi.mock("./plan-staff-notice", () => ({ planStaffNotice: () => ({ send: true, recipients: ["zz@example.test"], mode: "link_only" }) }));
vi.mock("@/server/forms/pdf/load-response-pdf-data", () => ({
  loadResponsePdfData: async (ctx: unknown) => {
    seen.ctx = ctx;
    throw new Error("stop here");
  },
}));
vi.mock("@/lib/audit/write-audit", () => ({ writeAudit: async () => {} }));
vi.mock("@/lib/log/log-unexpected-error", () => ({ logUnexpectedError: () => {} }));
vi.mock("@/lib/permissions/load-role-permissions", () => ({ loadRolePermissions: async () => new Set() }));

import { notifyStaffOfResponse } from "./notify-staff-of-response";

describe("the staff notice job", () => {
  it("may read the company its PDF names, and no contacts", async () => {
    await notifyStaffOfResponse({ workspaceId: "ws1", formId: "f1", submissionId: "s1" });
    const ctx = seen.ctx as Ctx;
    expect(await hasPermission(ctx, "companies", "read")).toBe(true);
    expect(await hasPermission(ctx, "contacts", "read")).toBe(false);
  });
});
