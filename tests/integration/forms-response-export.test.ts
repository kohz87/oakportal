import "./load-test-env";
import { randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import JSZip from "jszip";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { db } from "@/lib/db/client";
import { PermissionError, ValidationError } from "@/lib/errors";
import { storeFile } from "@/lib/storage/store-file";
import { exportResponses } from "@/server/forms/export/export-responses";
import { listSubmissions } from "@/server/forms/list-submissions";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePngBytes } from "./helpers/make-png-bytes";
import { makeResponseFixture } from "./helpers/make-response-fixture";
import { makeVaultUser } from "./helpers/make-vault-user";

let storageDir: string;
let fx: Awaited<ReturnType<typeof makeResponseFixture>>;
let reader: Awaited<ReturnType<typeof makeVaultUser>>;
const NRIC = "S1234567A";
const SIGNATURE = "data:image/png;base64,iVBORw0KGgo=";

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "12".repeat(32);
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-export-"));
  process.env.STORAGE_PATH = storageDir;
  fx = await makeResponseFixture("forms-export");
  reader = await makeVaultUser("forms-export-reader", [["forms", "READ"]]);
  await db.formField.create({ data: { workspaceId: fx.workspaceId, formId: fx.formId, type: "SIGNATURE", key: "sign", label: "Signature", position: 4 } });
});

afterAll(async () => {
  await deleteTestWorkspace(db, fx.workspaceId);
  await deleteTestWorkspace(db, reader.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
});

async function open(result: { bytes: Uint8Array }) {
  const zip = await JSZip.loadAsync(result.bytes);
  const sheet = async (index: number) => zip.file("xl/worksheets/sheet" + index + ".xml")!.async("string");
  return { zip, sheet, workbook: await zip.file("xl/workbook.xml")!.async("string") };
}
const cell = (sheet: string, ref: string) => new RegExp('<c r="' + ref + '"[^>]*><is><t[^>]*>([^<]*)</t>').exec(sheet)?.[1] ?? null;

describe("the Excel export", () => {
  it("is a valid workbook with the responses, masked answers, tags, files, a signature as Signed, and the details sheet", async () => {
    const file = await storeFile(fx.staff.ctx, { name: "passport-front.png", mimeType: "image/png", bytes: makePngBytes(8, 8) });
    const response = await fx.addResponse({
      respondentEmail: "mei@example.test",
      answers: { name: "=1+1", company: "Kopi & Lane <Pte>", email: "mei@example.test", sign: SIGNATURE, passport: [file.id] },
      metadata: { responseReviewStatus: "needs_follow_up", responseTags: ["Priority", "VIP"] },
      submittedAt: new Date("2026-03-10T06:05:00Z"),
    });
    await db.formUpload.create({ data: { workspaceId: fx.workspaceId, formId: fx.formId, submissionId: response.id, fieldKey: "passport", fileId: file.id } });
    await fx.addResponse({ answers: { name: "Customer " + NRIC } });
    const result = await exportResponses(fx.staff.ctx, { formId: fx.formId, scope: "all" });
    expect(result.fileName).toMatch(/^ux-forms-export-[a-z0-9]+-responses-\d{4}-\d{2}-\d{2}\.xlsx$/);
    expect(result.responses).toBe(3);
    const { sheet, workbook } = await open(result);
    expect(workbook).toContain('name="Responses"');
    expect(workbook).toContain('name="Export details"');
    expect(workbook).not.toContain('name="Drafts"');
    const first = await sheet(1);
    expect(first).toContain('state="frozen"');
    expect(first).toContain('<autoFilter ref="A1:M4"/>');
    expect(["A1", "B1", "C1", "D1", "E1", "F1", "G1", "H1", "I1"].map((ref) => cell(first, ref))).toEqual([
      "Reference", "Status", "Submitted", "Respondent", "Email", "Tags", "Attachments", "Attachment names", "Your name",
    ]);
    // Find the row of the full response (newest first: the one submitted on 10 Mar 2026 comes after the one just made, so look it up by reference).
    const row = first.split("<row ").find((chunk) => chunk.includes(response.id.slice(-8).toUpperCase()))!;
    expect(row).toContain("Needs follow-up");
    expect(row).toContain("10 Mar 2026");
    expect(row).toContain("Priority, VIP");
    expect(row).toContain("passport-front.png");
    // The file question's own cell reads as the file's name, not as a count.
    expect(row).toMatch(/passport-front\.png<\/t><\/is><\/c><c r="M\d+"/);
    expect(row).toContain("Signed");
    expect(row).not.toContain("iVBOR");
    // Text that begins with = stays text, and markup is escaped.
    expect(row).toContain(">=1+1<");
    expect(row).toContain("Kopi &amp; Lane &lt;Pte&gt;");
    // An ID number typed into a box is masked as on screen.
    expect(first).not.toContain(NRIC);
    const details = await sheet(2);
    expect(details).toContain("Responses exported");
    expect(details).toContain("All responses");
  });

  it("matches the list: current filters give the same responses as the screen, and selected gives exactly those", async () => {
    const f = await makeResponseFixture("forms-export-scope");
    try {
      const a = await f.addResponse({ metadata: { responseReviewStatus: "reviewed", responseTags: ["Keep"] }, submittedAt: new Date("2026-04-01T04:00:00Z") });
      await f.addResponse({ metadata: { responseTags: ["Skip"] }, submittedAt: new Date("2026-04-02T04:00:00Z") });
      const c = await f.addResponse({ metadata: { responseTags: ["Keep", "Skip"] }, submittedAt: new Date("2026-05-02T04:00:00Z") });
      const filters = { status: "reviewed", tags: ["keep"] };
      const onScreen = await listSubmissions(f.staff.ctx, { formId: f.formId, ...filters });
      const filtered = await exportResponses(f.staff.ctx, { formId: f.formId, scope: "filtered", ...filters });
      expect(filtered.responses).toBe(onScreen.total);
      expect(filtered.responses).toBe(1);
      // All keeps the date range and tags, but not the status word.
      const all = await exportResponses(f.staff.ctx, { formId: f.formId, scope: "all", ...filters, from: "2026-04-01", to: "2026-04-30" });
      expect(all.responses).toBe(1);
      const noKeep = await exportResponses(f.staff.ctx, { formId: f.formId, scope: "all", notTags: ["skip"] });
      expect(noKeep.responses).toBe(1);
      const selected = await exportResponses(f.staff.ctx, { formId: f.formId, scope: "selected", ids: [c.id] });
      expect(selected.responses).toBe(1);
      const sheet = await (await open(selected)).sheet(1);
      expect(sheet).toContain(c.id.slice(-8).toUpperCase());
      expect(sheet).not.toContain(a.id.slice(-8).toUpperCase());
      await expect(exportResponses(f.staff.ctx, { formId: f.formId, scope: "selected", ids: [] })).rejects.toThrow(ValidationError);
      // Another workspace's response id gives nothing.
      expect((await exportResponses(f.staff.ctx, { formId: f.formId, scope: "selected", ids: [fxResponseId] })).responses).toBe(0);
    } finally {
      await deleteTestWorkspace(db, f.workspaceId);
    }
  });

  it("adds the saved drafts as their own sheet, masked, and none for a selection", async () => {
    await db.formDraft.create({
      data: {
        workspaceId: fx.workspaceId,
        formId: fx.formId,
        respondentName: "Draft Person",
        respondentEmail: "draft@example.test",
        draftTokenHash: randomBytes(16).toString("hex"),
        draftTokenEncrypted: encryptText("token-" + randomBytes(6).toString("hex")),
        answers: { name: "Draft " + NRIC },
        metadata: { locale: "en" },
        expiresAt: new Date(Date.now() + 86_400_000),
      },
    });
    const withDrafts = await exportResponses(fx.staff.ctx, { formId: fx.formId, scope: "all", includeDrafts: true });
    expect(withDrafts.drafts).toBe(1);
    const { sheet, workbook } = await open(withDrafts);
    expect(workbook).toContain('name="Drafts"');
    const drafts = await sheet(2);
    expect(drafts).toContain("Draft Person");
    expect(drafts).not.toContain(NRIC);
    const picked = await exportResponses(fx.staff.ctx, { formId: fx.formId, scope: "selected", ids: [fxResponseId], includeDrafts: true });
    expect(picked.drafts).toBe(0);
  });

  it("is audited with counts only, and needs a signed-in person", async () => {
    await exportResponses(fx.staff.ctx, { formId: fx.formId, scope: "all", q: "needle" });
    const audit = await db.auditLog.findFirstOrThrow({ where: { action: "FORM_RESPONSES_EXPORTED", resourceId: fx.formId }, orderBy: { at: "desc" } });
    expect(audit.after).toMatchObject({ scope: "all", responses: expect.any(Number), drafts: 0 });
    expect(JSON.stringify(audit.after)).not.toContain("passport-front");
    await expect(exportResponses({ ...fx.staff.ctx, actor: "agent" }, { formId: fx.formId, scope: "all" })).rejects.toThrow(PermissionError);
    await expect(exportResponses(reader.ctx, { formId: fx.formId, scope: "all" })).rejects.toThrow();
  });
});

let fxResponseId = "";
beforeAll(async () => {
  fxResponseId = (await fx.addResponse()).id;
});

describe("ID numbers in file names", () => {
  it("are masked in the question's own cell and in the attachment names", async () => {
    const file = await storeFile(fx.staff.ctx, { name: NRIC + " passport.png", mimeType: "image/png", bytes: makePngBytes(8, 8) });
    const response = await fx.addResponse({ answers: { name: "File name check", passport: [file.id] } });
    await db.formUpload.create({ data: { workspaceId: fx.workspaceId, formId: fx.formId, submissionId: response.id, fieldKey: "passport", fileId: file.id } });
    const result = await exportResponses(fx.staff.ctx, { formId: fx.formId, scope: "all", includeDrafts: true });
    const { zip } = await open(result);
    for (const name of Object.keys(zip.files).filter((entry) => entry.endsWith(".xml"))) {
      expect(await zip.file(name)!.async("string"), name).not.toContain(NRIC);
    }
  });
});

describe("an export cut at its limit", () => {
  it("says how many matched on the details sheet", async () => {
    const result = await exportResponses(fx.staff.ctx, { formId: fx.formId, scope: "all", includeDrafts: false }, { rowLimit: 2 });
    expect(result.responses).toBe(2);
    const { sheet } = await open(result);
    const details = await sheet(2);
    expect(details).toMatch(/Responses exported<\/t><\/is><\/c><c r="B\d+"[^>]*><is><t[^>]*>2 of \d+</);
    expect(details).toContain("An export holds at most 2 responses");
  });
});
