import "./load-test-env";
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { createTemplate } from "@/server/templates/create-template";
import { generateBrowserKit } from "./helpers/generate-browser-kit";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";

const KEY = "agreement.effectiveDate";

// Join review of 28 Dec 2026, points 1 to 3.
describe.skipIf(!existsSync(chromePath()))("The date of an agreement in Generate documents, in Chrome", () => {
  const kit = generateBrowserKit("generate-agreement-date");
  const { now, failures, button, quiet, start, create, made, paper, under } = kit;
  const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
  const stop = () => now.page.evaluate(() => document.querySelector<HTMLElement>(".gen-nav .gen-stop")?.innerText ?? null);
  const boxText = () => now.page.$eval(`[data-live-key="${KEY}"]`, (el) => (el as HTMLElement).innerText);
  const boxValue = () => now.page.$eval(kit.box(KEY), (el) => (el as HTMLInputElement).value);
  const own = async () => {
    await kit.wait(2500);
    const [draft] = await db.generationWizardDraft.findMany({ where: { workspaceId: now.t.ws.id } });
    return JSON.stringify((draft!.state as { own: unknown }).own);
  };
  const begin = async () => {
    const role = await makeRole(now.t.ws.id, [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["companies", "READ"], ["contacts", "READ"], ["billing", "READ"], ["vault", "CREATE"], ["vault", "READ"]] as never);
    const user = await makeUser({ name: "ZZ UX TEST Preparer with Money" });
    await makeMembership(user.id, now.t.ws.id, role.id);
    now.ctx = personCtx(user.id, now.t.ws.id, role.id);
    const [company] = now.t.companies;
    const content = [line("Agreed with {{company.name}} (UEN {{company.uen}}) with effect from {{agreement.effectiveDate}}."), { type: "oakSection", attrs: newSectionAttrs("cos", "Companies", "required"), content: [{ type: "oakAgreement", attrs: { prints: { part: "companies", lines: null } } }] }];
    const { value: letter } = await createTemplate(now.t.maker, { name: "ZZ UX TEST Services letter", category: "CONTRACT", pageSize: "A4", contentJson: { type: "doc", content } } as never);
    const paperOf = await db.generatedDocument.create({ data: { workspaceId: now.t.ws.id, companyId: company!.id, title: "ZZ UX TEST Agreement", content: "", placeholderData: {}, createdById: user.id, status: "DRAFT" } });
    const { id } = await db.serviceAgreement.create({ data: { workspaceId: now.t.ws.id, generatedDocumentId: paperOf.id, primaryCompanyId: company!.id, authorizedRepresentativeSnapshots: [], signerContactIds: [], agreementDate: new Date("2026-11-25"), effectiveDate: new Date("2027-01-01"), status: "DRAFT", entities: { create: { companyId: company!.id, nameSnapshot: "ZZ Kopi", uenSnapshot: "ZZ", displayOrder: 0 } } } });
    await start([letter]);
    expect(await paper()).toContain("with effect from 1 Jan 2027.");
    return { change: (data: object) => db.serviceAgreement.update({ where: { id }, data }), result: async () => (await made()).find((one) => one.title.includes("Services letter"))?.content.replace(/<[^>]+>/g, "") ?? "" };
  };

  it("a blank or “the date of signing” over it gives way at once, says why, is no answer, and Generate goes on", async () => {
    const { result } = await begin();
    for (let times = 0; times < 2; times++) {
      await under(KEY, "Print “the date of signing” instead");
      await kit.wait();
      expect(await boxText()).toContain("The agreement has 1 Jan 2027, so the document prints that.");
      expect(await boxValue()).toContain("1 Jan 2027");
      expect(await paper()).toContain("with effect from 1 Jan 2027.");
    }
    await kit.fill(KEY, "");
    expect(await boxText()).toContain("The agreement has 1 Jan 2027, so the document prints that.");
    expect(await paper()).toContain("with effect from 1 Jan 2027.");
    expect(await own()).not.toContain(KEY);
    // Another day may still be typed, and taken back.
    await kit.fill(KEY, "3 Feb 2027");
    await quiet();
    expect(await paper()).toContain("with effect from 3 Feb 2027.");
    expect(await boxText()).not.toContain("so the document prints that");
    await kit.fill(KEY, "");
    await quiet();
    expect(await own()).not.toContain(KEY);
    await create();
    expect(await result()).toContain("with effect from 1 Jan 2027.");
    expect(failures).toEqual([]);
  }, 180_000);

  it("another date in the agreement stops Generate once, by its name", async () => {
    const { change, result } = await begin();
    await change({ effectiveDate: new Date("2027-02-01") });
    await button("Generate");
    await quiet();
    expect(await stop()).toMatch(/^The agreement effective date changed in ZZ UX TEST Services letter for /);
    await create();
    expect(await result()).toContain("with effect from 1 Feb 2027.");
  }, 180_000);

  it("a code typed over the UEN stands at its box, or in the bar once its group is folded, and the line in the bar leads to the box", async () => {
    await begin();
    // The values of the record stand in a group that is closed.
    await now.page.evaluate((box) => document.querySelector(box)!.closest("details")?.setAttribute("open", ""), kit.box("company.uen"));
    await kit.fill("company.uen", "{{> zz-bank}}");
    await quiet();
    expect(await stop()).toBe("Still to settle here: UEN.");
    expect(await kit.said()).toContain("would print as it stands");
    await now.page.evaluate((box) => document.querySelector(box)!.closest("details")!.removeAttribute("open"), kit.box("company.uen"));
    await kit.wait(200);
    expect(await kit.said()).toContain("would print as it stands");
    await now.page.click(".gen-nav .gen-stop .live-link");
    await kit.wait(600);
    expect(await now.page.evaluate(() => document.activeElement?.closest("[data-live-key]")?.getAttribute("data-live-key"))).toBe("company.uen");
    await kit.fill("company.uen", "ZZ1");
    await quiet();
    expect(await stop()).toBeNull();
  }, 180_000);
});
