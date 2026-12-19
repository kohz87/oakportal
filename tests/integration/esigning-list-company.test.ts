import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// The Company search of the list: it narrows the rows and the tab counts, and combines with the search and the top-bar company.
// Test data only (made-up ZZ UX TEST names); the test database only, no network.
const GRANTS: ["esigning", "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["esigning", "CREATE"],
  ["esigning", "READ"],
  ["esigning", "UPDATE"],
  ["esigning", "APPROVE"],
];

describe("the e-signing list's Company search", () => {
  it("narrows the rows and every tab count to the company names that match, without the tab", async () => {
    const staff = await makeVaultUser("esign-company-search", GRANTS);
    try {
      const alpha = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "UX0000001A", name: "ZZ UX TEST Alpha Pte Ltd" } });
      const beta = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "UX0000002B", name: "ZZ UX TEST Beta Pte Ltd" } });
      await createEnvelopeDraft(staff.ctx, { title: "ZZ UX TEST one", companyId: alpha.id });
      const alphaSent = await createEnvelopeDraft(staff.ctx, { title: "ZZ UX TEST two", companyId: alpha.id });
      await db.esigningEnvelope.update({ where: { id: alphaSent.envelopeId }, data: { status: "SENT" } });
      await createEnvelopeDraft(staff.ctx, { title: "ZZ UX TEST one", companyId: beta.id });
      await createEnvelopeDraft(staff.ctx, { title: "ZZ UX TEST ad hoc" });

      const alphaOnly = await listEnvelopes(staff.ctx, { companyName: "alpha" });
      expect(alphaOnly.total).toBe(2);
      expect(alphaOnly.rows.map((row) => row.companyName).sort()).toEqual(["ZZ UX TEST Alpha Pte Ltd", "ZZ UX TEST Alpha Pte Ltd"]);
      expect(alphaOnly.counts.all).toBe(2);
      expect(alphaOnly.counts.draft).toBe(1);
      expect(alphaOnly.counts.wait).toBe(1);

      // The counts follow the company, never the tab: with the Draft tab, Waiting still counts its envelope.
      const draftTab = await listEnvelopes(staff.ctx, { companyName: "alpha", status: "draft" });
      expect(draftTab.total).toBe(1);
      expect(draftTab.counts.wait).toBe(1);
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  }, 120_000);

  it("never shows an envelope with no company when a company text is given, and shows it with none", async () => {
    const staff = await makeVaultUser("esign-company-adhoc", GRANTS);
    try {
      const alpha = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "UX0000003C", name: "ZZ UX TEST Alpha Pte Ltd" } });
      await createEnvelopeDraft(staff.ctx, { title: "ZZ UX TEST ad hoc", companyId: alpha.id });
      await createEnvelopeDraft(staff.ctx, { title: "ZZ UX TEST ad hoc two" });
      expect((await listEnvelopes(staff.ctx, { companyName: "ZZ UX TEST" })).total).toBe(1);
      expect((await listEnvelopes(staff.ctx, {})).total).toBe(2);
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  }, 120_000);

  it("treats % and _ as plain characters, and matches both companies for a shared name", async () => {
    const staff = await makeVaultUser("esign-company-wildcards", GRANTS);
    try {
      const alpha = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "UX0000004D", name: "ZZ UX TEST Alpha Pte Ltd" } });
      const beta = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "UX0000005E", name: "ZZ UX TEST Beta Pte Ltd" } });
      await createEnvelopeDraft(staff.ctx, { title: "ZZ UX TEST one", companyId: alpha.id });
      await createEnvelopeDraft(staff.ctx, { title: "ZZ UX TEST two", companyId: beta.id });
      expect((await listEnvelopes(staff.ctx, { companyName: "%" })).total).toBe(0);
      expect((await listEnvelopes(staff.ctx, { companyName: "_" })).total).toBe(0);
      expect((await listEnvelopes(staff.ctx, { companyName: "ZZ UX" })).total).toBe(2);
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  }, 120_000);

  it("applies together with the search text and with the top-bar company", async () => {
    const staff = await makeVaultUser("esign-company-combined", GRANTS);
    try {
      const alpha = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "UX0000006F", name: "ZZ UX TEST Alpha Pte Ltd" } });
      const beta = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "UX0000007G", name: "ZZ UX TEST Beta Pte Ltd" } });
      await createEnvelopeDraft(staff.ctx, { title: "ZZ UX TEST one", companyId: alpha.id });
      await createEnvelopeDraft(staff.ctx, { title: "ZZ UX TEST one", companyId: beta.id });
      await createEnvelopeDraft(staff.ctx, { title: "ZZ UX TEST two", companyId: beta.id });

      const combined = await listEnvelopes(staff.ctx, { q: "one", companyName: "beta" });
      expect(combined.total).toBe(1);
      expect(combined.rows[0]?.companyName).toBe("ZZ UX TEST Beta Pte Ltd");

      // The top-bar company scope and the Company text are both applied: a text for the other company finds nothing.
      expect((await listEnvelopes(staff.ctx, { companyId: alpha.id, companyName: "beta" })).total).toBe(0);
      expect((await listEnvelopes(staff.ctx, { companyId: beta.id, companyName: "beta" })).total).toBe(2);
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  }, 120_000);

  it("still refuses a user without the e-signing read permission", async () => {
    const staff = await makeVaultUser("esign-company-no-read", []);
    try {
      await expect(listEnvelopes(staff.ctx, { companyName: "alpha" })).rejects.toBeInstanceOf(PermissionError);
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  }, 120_000);
});
