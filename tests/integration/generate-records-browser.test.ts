import "./load-test-env";
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { generateBrowserKit } from "./helpers/generate-browser-kit";

// What the records say when somebody presses Generate is what is made: what was read before is no choice of anybody (docs/INVARIANTS.md).
describe.skipIf(!existsSync(chromePath()))("The records change while a batch is open, in Chrome", () => {
  const kit = generateBrowserKit("generate-records");
  const { now, failures, button, quiet, start, create, made, paper, company, doc } = kit;
  const stop = () => now.page.evaluate(() => document.querySelector<HTMLElement>(".gen-nav .gen-stop")?.innerText ?? null);
  const join = (companyId: string, name = "ZZ New Joiner") => db.companyOfficer.create({ data: { workspaceId: now.t.ws.id, companyId, role: "DIRECTOR", name } });
  const isOff = () => now.page.$eval('.gen-nav button[aria-label="Generate"]', (el) => (el as HTMLButtonElement).disabled);
  const of = async (companyId: string) => (await made()).find((one) => one.companyId === companyId)!.content;

  it("a director who joined, and none who left, stand in the document of a company nobody opened", async () => {
    const [a, b] = [now.t.companies[0]!, now.t.companies[1]!];
    const left = await join(b.id, "ZZ Second Dir");
    await start([now.t.resolution], [a, b]);
    await join(b.id);
    await db.companyOfficer.update({ where: { id: left.id }, data: { isCurrent: false } });
    await create();
    const text = await of(b.id);
    expect([text.includes("ZZ New Joiner"), text.includes("ZZ Tan Siti"), text.includes("ZZ Second Dir")]).toEqual([true, true, false]);
    expect(failures).toEqual([]);
  }, 180_000);

  it("the draft keeps nothing the server filled in", async () => {
    await start([now.t.resolution], now.t.companies);
    await kit.wait(2500);
    const [draft] = await db.generationWizardDraft.findMany({ where: { workspaceId: now.t.ws.id } });
    expect(draft!.state).toMatchObject({ people: {}, companyAnswers: {}, personAnswers: {} });
  }, 90_000);

  it("the first look at a company shows its records of now, though it was read before, and its document has them", async () => {
    const [a, b] = [now.t.companies[0]!, now.t.companies[1]!];
    await start([now.t.resolution], [a, b]);
    await join(b.id);
    await db.company.update({ where: { id: b.id }, data: { name: "ZZ UX TEST Renamed Pte. Ltd." } });
    await company(b.id);
    const shown = await paper();
    expect([shown.includes("Renamed"), shown.includes("ZZ New Joiner")]).toEqual([true, true]);
    await create();
    const text = await of(b.id);
    expect([text.includes("Renamed"), text.includes("ZZ New Joiner")]).toEqual([true, true]);
  }, 180_000);

  it("what changed since it was on the screen stops Generate once, by name, for every document it is in", async () => {
    const [a] = [now.t.companies[0]!];
    await start([now.t.letter, now.t.resolution], [a]);
    await doc("resolution");
    await quiet();
    await db.company.update({ where: { id: a.id }, data: { name: "ZZ UX TEST Moved Pte. Ltd." } });
    await button("Generate");
    await quiet();
    const said = (await stop())!;
    expect(said).toMatch(/^The company name changed in /);
    expect(said).not.toContain("people on record");
    expect([said.includes("Cover letter"), said.includes("resolution")]).toEqual([true, true]);
    expect(await made()).toHaveLength(0);
    await create();
    expect(await of(a.id)).toContain("Moved");
  }, 180_000);

  it("a director who joins stops nothing for documents that print no director, and is named for the one that lists them", async () => {
    const [a] = [now.t.companies[0]!];
    await start([now.t.letter, now.t.consent, now.t.resolution], [a]);
    await doc("Consent");
    await quiet();
    await join(a.id);
    // The letter and the consent were seen, the resolution was not.
    await create();
    expect(await of(a.id)).not.toBe("");
    expect(await made()).toHaveLength(3);
    await now.screen.leave();
    await start([now.t.letter, now.t.resolution], [a]);
    await doc("resolution");
    await quiet();
    await join(a.id, "ZZ Later Joiner");
    await button("Generate");
    await quiet();
    const said = (await stop())!;
    expect(said).toMatch(/^The people on record changed in ZZ UX TEST Directors’ resolution for /);
    expect(said).not.toContain("Cover letter");
  }, 180_000);

  it("a check the server refuses or never answers is said in the bar, for the company it is about, and the next press can go on", async () => {
    const [a, b] = [now.t.companies[0]!, now.t.companies[1]!];
    await start([now.t.letter, now.t.word], [a, b]);
    await company(b.id);
    await company(a.id);
    now.screen.fail = (name, input) => name === "open-setup-documents-action" && (input as { companyId: string }).companyId === b.id;
    await button("Generate");
    await quiet();
    expect(await stop()).toContain("Harbour Kite: ZZ refused by the test.");
    expect(await isOff()).toBe(false);
    now.screen.fail = null;
    now.screen.cut = true;
    await button("Generate");
    await kit.wait(1500);
    expect(await stop()).toContain("could not be reached");
    now.screen.cut = false;
    await create();
  }, 180_000);
});
