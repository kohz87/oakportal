import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { makeFormPublicCtx } from "@/server/forms/public/make-form-public-ctx";
import { checkCompanyName } from "@/server/forms/name-check/check-company-name";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeWorkspace } from "./helpers/make-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";
import { addFormField } from "@/server/forms/add-form-field";
import { createForm } from "@/server/forms/create-form";
import { publishForm } from "@/server/forms/publish-form";
import { submitFormAnswers } from "@/server/forms/submit-form-answers";
import { readNameCheckResults } from "@/lib/forms/name-check/read-name-check-results";

// The register query (the real SQL) on the test database, with made-up "ZZ UX TEST" rows. The form visitor's ctx has no ACRA
// permission, so this also shows that the check reads the register without one.
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const row = (uen: string, entityName: string, entityStatus: string, entityType: string) => ({
  uen,
  entityName,
  entityStatus,
  entityType,
  dataAsOf: "2026-12-21",
});

describe("checkCompanyName on the register (real database)", () => {
  let workspaceId = "";
  let otherWorkspaceId = "";

  beforeAll(async () => {
    const ws = await makeWorkspace("name-check");
    workspaceId = ws.id;
    workspaces.push(ws.id);
    const other = await makeWorkspace("name-check-other");
    otherWorkspaceId = other.id;
    workspaces.push(other.id);
    await db.acraSyncState.create({
      data: { workspaceId, id: "main", collectionLastUpdatedAt: "2026-12-21T04:00:00.000Z", entityCount: 4 },
    });
    await db.acraEntity.createMany({
      data: [
        row("2030000201A", "ZZ UX TEST CONSULTING PTE. LTD.", "Live Company", "Local Company"),
        row("2030000202B", "ZZ UX TEST STRUCK PTE. LTD.", "Struck Off", "Local Company"),
        row("2030000203C", "ZZ UX TEST LLP CONSULTING", "Live Company", "Limited Liability Partnership"),
        row("2030000204D", "ZZ UX TEST NA CONSULTING PTE LTD", "na", "Local Company"),
      ].map((entry) => ({ ...entry, workspaceId })),
    });
    // The other workspace holds a live company with the same name: it must never be used for this one.
    await db.acraSyncState.create({ data: { workspaceId: otherWorkspaceId, id: "main", collectionLastUpdatedAt: "2026-12-21", entityCount: 1 } });
    await db.acraEntity.create({ data: { workspaceId: otherWorkspaceId, ...row("2030000205E", "ZZ UX TEST OTHER CONSULTING", "Live Company", "Local Company") } });
  }, 60_000);

  it("returns only the live local company with the same name, with its public facts", async () => {
    const result = await checkCompanyName(makeFormPublicCtx(workspaceId, "form-name-check"), "ZZ UX TEST CONSULTING");
    expect(result.assessment).toBe("IDENTICAL");
    expect(result.available).toBe(false);
    expect(result.dataAsOf).toBe("2026-12-21T04:00:00.000Z");
    expect(result.records).toEqual([
      { uen: "2030000201A", entityName: "ZZ UX TEST CONSULTING PTE. LTD.", entityStatus: "Live Company", matchType: "IDENTICAL" },
    ]);
  }, 60_000);

  it("never returns a struck-off, other-type or status-less company, and does not see another workspace's register", async () => {
    const result = await checkCompanyName(makeFormPublicCtx(workspaceId, "form-name-check"), "ZZ UX TEST STRUCK");
    expect(result.records).toEqual([]);
    expect(result.assessment).toBe("AVAILABLE");
    const other = await checkCompanyName(makeFormPublicCtx(workspaceId, "form-name-check"), "ZZ UX TEST OTHER CONSULTING");
    expect(other.records).toEqual([]);
    const na = await checkCompanyName(makeFormPublicCtx(workspaceId, "form-name-check"), "ZZ UX TEST NA CONSULTING PTE LTD");
    expect(na.records).toEqual([]);
  }, 60_000);

  it("finds a short or differently punctuated name by its joined key (not by search words)", async () => {
    const ws = await makeWorkspace("name-check-keys");
    workspaces.push(ws.id);
    await db.acraSyncState.create({ data: { workspaceId: ws.id, id: "main", collectionLastUpdatedAt: "2026-12-21", entityCount: 5 } });
    await db.acraEntity.createMany({
      data: [
        row("2030000501A", "3M CONSULTING PTE. LTD.", "Live Company", "Local Company"),
        row("2030000502B", "KK SOLUTIONS PTE. LTD.", "Live Company", "Local Company"),
        row("2030000503C", "A1 CONSULTING PTE. LTD.", "Live Company", "Local Company"),
        row("2030000504D", "J & J SERVICES PTE. LTD.", "Live Company", "Local Company"),
        row("2030000505E", "O'NEILL SERVICES PTE. LTD.", "Live Company", "Local Company"),
      ].map((entry) => ({ ...entry, workspaceId: ws.id })),
    });
    const ctx = makeFormPublicCtx(ws.id, "form-name-check");
    for (const typed of ["3M Consulting", "KK Solutions", "A1 Consulting", "J & J Services", "Oneill Services"]) {
      expect((await checkCompanyName(ctx, typed)).assessment, typed).toBe("IDENTICAL");
    }
  }, 60_000);

  it("answers a free name that holds a common word (601 registered names hold it), and finds the taken ones", async () => {
    const ws = await makeWorkspace("name-check-many");
    workspaces.push(ws.id);
    await db.acraSyncState.create({ data: { workspaceId: ws.id, id: "main", collectionLastUpdatedAt: "2026-12-21", entityCount: 604 } });
    const crowd = Array.from({ length: 601 }, (_, i) => row("20300006" + String(i).padStart(3, "0") + "A", "ZZ UX TEST AAA " + String(i).padStart(3, "0") + " GLOBAL PTE. LTD.", "Live Company", "Local Company"));
    await db.acraEntity.createMany({ data: crowd.map((entry) => ({ ...entry, workspaceId: ws.id })) });
    await db.acraEntity.createMany({
      data: [
        row("2030000690A", "ZZ UX TEST ZENITH PTE. LTD.", "Live Company", "Local Company"),
        row("2030000691B", "ZZ UX TEST O'NEILL SOLUTIONS GLOBAL PTE. LTD.", "Live Company", "Local Company"),
        row("2030000692C", "ZZ UX TEST ZED CONSULTANCY GLOBAL PTE. LTD.", "Live Company", "Local Company"),
      ].map((entry) => ({ ...entry, workspaceId: ws.id })),
    });
    const ctx = makeFormPublicCtx(ws.id, "form-name-check");
    const free = await checkCompanyName(ctx, "ZZ UX TEST YONDER GLOBAL");
    expect(free.assessment).toBe("AVAILABLE");
    expect(free.reasonCodes).toEqual([]);
    expect((await checkCompanyName(ctx, "ZZ UX TEST Zenith Asia Pacific")).records.map((r) => r.uen)).toEqual(["2030000690A"]);
    expect((await checkCompanyName(ctx, "ZZ UX TEST ONeill Solutions Global")).records.map((r) => r.uen)).toEqual(["2030000691B"]);
    const similar = await checkCompanyName(ctx, "ZZ UX TEST ZED Consulting Global");
    expect(similar.assessment).toBe("SIMILAR_WARNING");
    expect(similar.records.map((r) => r.uen)).toEqual(["2030000692C"]);
    await db.acraEntity.create({ data: { workspaceId: ws.id, ...row("2030000699Z", "ZZ UX TEST ZENITH GLOBAL PTE. LTD.", "Live Company", "Local Company") } });
    expect((await checkCompanyName(ctx, "ZZ UX TEST ZENITH GLOBAL")).assessment).toBe("IDENTICAL");
  }, 60_000);

  it("finds a taken name whatever its plurals, SINGAPORE or similar word, and is not flooded by longer names", async () => {
    const ws = await makeWorkspace("name-check-shapes");
    workspaces.push(ws.id);
    await db.acraSyncState.create({ data: { workspaceId: ws.id, id: "main", collectionLastUpdatedAt: "2026-12-21", entityCount: 400 } });
    const others = Array.from({ length: 300 }, (_, i) => row("20300008" + String(i).padStart(3, "0") + "A", "QX " + String(i).padStart(3, "0") + " TRADERS PTE. LTD.", "Live Company", "Local Company"));
    await db.acraEntity.createMany({
      data: [
        row("2030000801A", "KK SOLUTIONS SERVICES PTE. LTD.", "Live Company", "Local Company"),
        row("2030000802B", "3M PARTNERS CONSULTING PTE. LTD.", "Live Company", "Local Company"),
        row("2030000803C", "KK SINGAPORE SERVICES PTE. LTD.", "Live Company", "Local Company"),
        row("2030000804D", "KK CONSULTANCY PTE. LTD.", "Live Company", "Local Company"),
        row("2030000805E", "QX PTE. LTD.", "Live Company", "Local Company"),
        row("2030000806F", "ZZ UX TEST ENTERPRISES SYSTEMS PTE. LTD.", "Live Company", "Local Company"),
        ...others,
      ].map((entry) => ({ ...entry, workspaceId: ws.id })),
    });
    const ctx = makeFormPublicCtx(ws.id, "form-name-check");
    const typed: [string, string, string][] = [
      ["KK SOLUTIONS SERVICES PTE. LTD.", "2030000801A", "IDENTICAL"],
      ["KK Solution Service", "2030000801A", "IDENTICAL"],
      ["3M PARTNERS CONSULTING PTE. LTD.", "2030000802B", "IDENTICAL"],
      ["KK SINGAPORE SERVICES PTE. LTD.", "2030000803C", "IDENTICAL"],
      ["KK Singapore Services", "2030000803C", "IDENTICAL"],
      ["KK Consulting", "2030000804D", "SIMILAR_WARNING"],
      ["QX Holdings", "2030000805E", "IDENTICAL"],
      ["QX Group", "2030000805E", "IDENTICAL"],
      ["ZZ UX TEST Enterprise System", "2030000806F", "IDENTICAL"],
    ];
    for (const [name, uen, assessment] of typed) {
      const result = await checkCompanyName(ctx, name);
      expect([name, result.assessment, result.records[0]?.uen], name).toEqual([name, assessment, uen]);
    }
  }, 60_000);

  it("finds a taken name typed exactly as registered, whatever way its joined words can be cut, and never calls an unreadable name free", async () => {
    const ws = await makeWorkspace("name-check-cuts");
    workspaces.push(ws.id);
    const names = [
      "ZZUX PARTNERS SHIPPING PTE. LTD.", "ZZUX DESIGNS ERA PTE. LTD.", "ASIA PACIFIC HOLDINGS PTE. LTD.", "SINGAPORE TRADING COMPANY PTE LTD",
      "THE PARTNERSHIP PTE. LTD.", "ZZUX ADVISE RESOURCES PTE. LTD.", "ZZUX ADVISER YARD PTE. LTD.", "ZZUX CAFÉ PTE. LTD.",
    ];
    await db.acraSyncState.create({ data: { workspaceId: ws.id, id: "main", collectionLastUpdatedAt: "2026-12-21", entityCount: names.length } });
    await db.acraEntity.createMany({ data: names.map((name, i) => ({ workspaceId: ws.id, ...row("20300009" + String(i).padStart(2, "0") + "A", name, "Live Company", "Local Company") })) });
    const ctx = makeFormPublicCtx(ws.id, "form-name-check");
    const typed: [string, string][] = [
      ["ZZUX PARTNERS SHIPPING PTE. LTD.", "IDENTICAL"], ["ZZUX DESIGNS ERA PTE. LTD.", "IDENTICAL"], ["ZZUX ADVISE RESOURCES PTE. LTD.", "IDENTICAL"],
      ["ZZUX Advisor Yard", "SIMILAR_WARNING"], ["ZZUX CAFÉ PTE. LTD.", "IDENTICAL"], ["ZZUX Cafe", "IDENTICAL"],
    ];
    for (const [name, assessment] of typed) expect([name, (await checkCompanyName(ctx, name)).assessment], name).toEqual([name, assessment]);
    // Only ignored words: nothing is left to compare, so the answer is not "free". The register holds names like these.
    for (const name of ["ASIA PACIFIC HOLDINGS PTE. LTD.", "SINGAPORE TRADING COMPANY PTE LTD", "THE PARTNERSHIP PTE. LTD.", "中文公司"]) {
      const result = await checkCompanyName(ctx, name);
      expect([name, result.assessment, result.reasonCodes], name).toEqual([name, "UNAVAILABLE", ["NO_COMPARABLE_WORDS"]]);
    }
  }, 60_000);

  it("is UNAVAILABLE, not a block, for a workspace with no register yet", async () => {
    const ws = await makeWorkspace("name-check-empty");
    workspaces.push(ws.id);
    const result = await checkCompanyName(makeFormPublicCtx(ws.id, "form-name-check"), "ZZ UX TEST CONSULTING");
    expect(result.assessment).toBe("UNAVAILABLE");
    expect(result.reasonCodes).toEqual(["CHECK_UNAVAILABLE"]);
  }, 60_000);
});

describe("a response to a form with a company name question (real database)", () => {
  it("checks the name again on submit and stores the result under nameCheckResults", async () => {
    const staff = await makeVaultUser("name-check-submit", [["forms", "READ"], ["forms", "CREATE"], ["forms", "UPDATE"], ["forms", "DELETE"]]);
    workspaces.push(staff.workspaceId);
    await db.acraSyncState.create({ data: { workspaceId: staff.workspaceId, id: "main", collectionLastUpdatedAt: "2026-12-21T04:00:00.000Z", entityCount: 1 } });
    await db.acraEntity.create({ data: { workspaceId: staff.workspaceId, ...row("2030000301A", "ZZ UX TEST HARBOUR PTE. LTD.", "Live Company", "Local Company") } });
    const form = await createForm(staff.ctx, { title: "ZZ UX TEST name check form" });
    const field = await addFormField(staff.ctx, { formId: form.id, type: "COMPANY_NAME_CHECK", label: "Proposed name", isRequired: true });
    await publishForm(staff.ctx, form.id);
    const respondent = { userId: null, workspaceId: staff.workspaceId, roleId: null, actor: "person", channel: "client-link", actorName: "ZZ UX TEST respondent", linkId: form.id } as const;
    const { submissionId } = await submitFormAnswers(respondent, { formId: form.id, answers: { [field.key]: "ZZ UX TEST HARBOUR" } });
    const stored = await db.formSubmission.findUniqueOrThrow({ where: { id: submissionId }, select: { metadata: true } });
    const result = readNameCheckResults(stored.metadata)[field.key];
    expect(result?.assessment).toBe("IDENTICAL");
    expect(result?.source).toBe("server");
  }, 60_000);
});
