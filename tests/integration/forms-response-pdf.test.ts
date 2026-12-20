import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { renderResponsePdf } from "@/server/forms/render-response-pdf";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResponseFixture } from "./helpers/make-response-fixture";

// This test starts the real Chrome the PDF code uses (the same one the respondent PDF route needs on the public process), so it has a long timeout.
const LONG = 120_000;
let fx: Awaited<ReturnType<typeof makeResponseFixture>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "78".repeat(32);
  fx = await makeResponseFixture("forms-pdf");
});

afterAll(async () => {
  await deleteTestWorkspace(db, fx.workspaceId);
});

describe("the staff response PDF", () => {
  it("is a real PDF named by the form's naming setting", async () => {
    await db.form.update({ where: { id: fx.formId }, data: { settings: { fileNaming: { pdfTemplate: "Answers-[name]-[form_slug]" } } } });
    const response = await fx.addResponse({ answers: { name: "Mei Ling Tan", company: "ZZ Harbourline Pte Ltd" } });
    const pdf = await renderResponsePdf(fx.staff.ctx, { formId: fx.formId, submissionId: response.id });
    expect(Buffer.from(pdf.bytes).subarray(0, 4).toString()).toBe("%PDF");
    expect(pdf.name).toBe("Answers-Mei Ling Tan-" + fx.slug + ".pdf");
  }, LONG);

  it("uses the plain name when no naming is set", async () => {
    await db.form.update({ where: { id: fx.formId }, data: { settings: {} } });
    const response = await fx.addResponse();
    const pdf = await renderResponsePdf(fx.staff.ctx, { formId: fx.formId, submissionId: response.id });
    expect(pdf.name.endsWith(".pdf")).toBe(true);
    expect(pdf.bytes.length).toBeGreaterThan(1000);
  }, LONG);
});
