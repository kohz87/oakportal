import "./load-test-env";
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { db } from "@/lib/db/client";
import { createTemplate } from "@/server/templates/create-template";
import { generateBrowserKit } from "./helpers/generate-browser-kit";

// Why Generate is off, wherever the person stands; and how each document stands, after a reload too. The review of 28 December 2026.
describe.skipIf(!existsSync(chromePath()))("The reason and the state of each document, in Chrome", () => {
  const kit = generateBrowserKit("generate-reason-seen", true);
  const { now, start, quiet, wait, said, button, doc, company, fill } = kit;
  const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
  const make = async (name: string, content: object[]) => (await createTemplate(now.t.maker, { name, category: "CONTRACT", pageSize: "A4", contentJson: { type: "doc", content } } as never)).value;
  const letter = (more = 0) => make("ZZ UX TEST Terms", [{ type: "oakSection", attrs: newSectionAttrs("top", "ZZ top", "required"), content: [line("Of {{company.name}}, audited by {{company.auditorName}}.")] }, { type: "oakSection", attrs: newSectionAttrs("more", "ZZ more", "on"), content: [line("Note {{zz_note}}."), ...Array.from({ length: more }, () => line("ZZ words of the terms."))] }]);
  const CODE = "see {{> zz-bank}} here";
  const isOn = () => now.page.evaluate(() => ![...document.querySelectorAll<HTMLButtonElement>(".gen-nav button")].find((one) => /^Generate/.test(one.innerText))!.disabled);
  const flip = async () => {
    await now.page.evaluate(() => document.querySelector<HTMLElement>('.live-side input[role=switch][aria-label="ZZ more"]')!.click());
    await quiet();
  };
  const pane = async (name: string) => {
    await now.page.evaluate((text) => [...document.querySelectorAll<HTMLElement>(".live-view button")].find((one) => one.innerText.trim() === text)?.click(), name);
    await wait(120);
  };
  // How often a sentence stands on the screen, the text of the document left out.
  const times = (words: string) =>
    now.page.evaluate((text) => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let count = 0;
      while (walker.nextNode()) {
        const { textContent, parentElement } = walker.currentNode;
        if (textContent!.includes(text) && !parentElement!.closest(".ProseMirror,script,style") && parentElement!.checkVisibility({ visibilityProperty: true })) count++;
      }
      return count;
    }, words);
  const counts = () => now.page.$eval(".overview-line .s", (one) => one.textContent!);
  const reload = async () => {
    const draft = await db.generationWizardDraft.findFirstOrThrow({ where: { workspaceId: now.t.ws.id } });
    await now.screen.leave();
    await now.screen.resume(draft.id);
    await now.page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
  };

  // Regression: the section was switched off, its box went, Generate stayed off and nothing said why. In folded record details nobody saw it either.
  it("whatever is folded, off, on another company or in the other pane, a Generate that is off has its whole reason on the screen once", async () => {
    const terms = await letter();
    const fold = (open: boolean) => now.page.evaluate((want) => document.querySelectorAll<HTMLDetailsElement>("details.live-details").forEach((one) => (one.open = want)), open);
    for (const key of ["zz_note", "company.auditorName"]) {
      await now.page.setViewport({ width: 1440, height: 900 });
      await start([terms, now.t.letter], now.t.companies);
      await fold(true);
      await fill(key, CODE);
      await quiet();
      for (const isSwitchedOn of [true, false]) {
        if (!isSwitchedOn) await flip();
        const stops = isSwitchedOn || key !== "zz_note";
        for (const at of ["here", "other document", "other company"]) {
          if (at === "other document") await doc("Cover letter");
          if (at === "other company") await company(now.t.companies[1]!.id);
          await quiet();
          for (const [width, height] of [[1440, 900], [390, 800], [720, 450]] as const) {
            await now.page.setViewport({ width, height });
            for (const isOpen of [true, false]) {
              await fold(isOpen);
              for (const name of ["Paper", "People and sections"]) {
                await pane(name);
                expect([key, isSwitchedOn, at, width, isOpen, name, await isOn(), await times("would print as it stands")]).toEqual([key, isSwitchedOn, at, width, isOpen, name, !stops, stops ? 1 : 0]);
              }
            }
          }
          await now.page.setViewport({ width: 1440, height: 900 });
        }
        await company(now.t.companies[0]!.id);
        await doc("Terms");
        await quiet();
      }
    }
    expect(kit.failures).toEqual([]);
  }, 400_000);

  it("an answer whose section is off lets the documents be made", async () => {
    await start([await letter()]);
    await fill("zz_note", CODE);
    await quiet();
    expect(await isOn()).toBe(false);
    await flip();
    expect(await isOn()).toBe(true);
    await flip();
    expect(await isOn()).toBe(false);
    await flip();
    await kit.create();
    expect((await kit.made()).map(({ content }) => content!.includes("zz-bank"))).toEqual([false]);
  }, 120_000);

  // Regression: the sentence covered the paper from the bar, or stood only in the pane that was not shown.
  it("on a phone the bar has one line of it, and the paper is seen under the sentence", async () => {
    await start([await letter(30), now.t.letter]);
    await fill("zz_note", CODE);
    await quiet();
    for (const [width, height] of [[390, 800], [360, 640]] as const) {
      await now.page.setViewport({ width, height });
      await pane("Paper");
      const at = await now.page.evaluate(() => {
        const [stop, bar, link] = [".gen-nav .gen-stop", ".gen-nav", ".gen-nav .gen-short"].map((name) => document.querySelector(name)!.getBoundingClientRect());
        return { stop: stop!.height, bar: bar!.height, words: link!.height, wide: document.documentElement.scrollWidth - innerWidth };
      });
      expect(at.stop).toBeLessThanOrEqual(46);
      expect(at.words).toBeLessThanOrEqual(24);
      expect(at.bar).toBeLessThanOrEqual(130);
      expect(at.wide).toBeLessThanOrEqual(0);
      await now.page.evaluate(() => document.querySelector(".tpl-paper")!.scrollIntoView());
      expect(await now.page.evaluate(() => document.querySelector(".gen-nav")!.getBoundingClientRect().top - Math.max(0, document.querySelector(".tpl-paper")!.getBoundingClientRect().top))).toBeGreaterThanOrEqual(200);
    }
  }, 120_000);

  // Regression: three documents were opened, "Draft saved" stood in the bar, and after a reload they were "Not opened yet".
  it("a look alone is saved, and a document whose records changed since says so and stops Generate once", async () => {
    const plain = await Promise.all(["One", "Two", "Three"].map((name) => make("ZZ UX TEST Note " + name, [line("Dear {{company.name}},")])));
    await start(plain);
    await doc("Note Two");
    await quiet();
    expect(await counts()).toBe("3 documents: 1 not opened yet, 2 complete");
    await wait(2500);
    await quiet();
    await reload();
    expect(await counts()).toBe("3 documents: 1 not opened yet, 2 complete");

    await wait(2500);
    await db.company.update({ where: { id: now.t.companies[0]!.id }, data: { name: "ZZ UX TEST Kopi Street Pte. Ltd." } });
    await reload();
    await doc("Note Three");
    await quiet();
    expect(await said()).toContain("Changed since you looked");
    await button("Generate");
    await quiet();
    expect(await said()).toMatch(/changed in .*Look at it again before you generate|changed in .*before you generate/);
    expect(await kit.made()).toEqual([]);
    await kit.create();
    expect(await kit.made()).toHaveLength(3);
    expect(kit.failures).toEqual([]);
  }, 180_000);

  // Regression: the saved trace held the record itself, so a change nobody can see stopped Generate after a reload.
  it("a record changed under a value typed over it, and somebody new on record who is not listed, change nothing after a reload", async () => {
    const id = now.t.companies[0]!.id;
    const signed = await make("ZZ UX TEST Signed", [line("Of {{company.name}}."), { type: "oakSection", attrs: { ...newSectionAttrs("who", "ZZ who", "required"), repeat: "directors" }, content: [line("{{director.name}} signs.")] }]);
    await start([now.t.letter, signed]);
    await doc("Signed");
    await quiet();
    await now.page.evaluate(() => document.querySelectorAll<HTMLDetailsElement>("details.live-details").forEach((one) => (one.open = true)));
    await fill("company.name", "ZZ Typed Name");
    await quiet();
    expect(await kit.paper()).toContain("Of ZZ Typed Name.");
    const before = await kit.paper();
    await wait(2500);
    await db.company.update({ where: { id }, data: { name: "ZZ UX TEST Kopi Street Pte. Ltd." } });
    await db.companyOfficer.create({ data: { workspaceId: now.t.ws.id, companyId: id, role: "SECRETARY", name: "ZZ New Secretary" } });
    await reload();
    // The first document is on the screen, so the signed one is known by its trace alone.
    expect(await said()).not.toMatch(/changed since you looked/i);
    await kit.create();
    const made = (await kit.made()).find(({ content }) => content!.includes("signs."))!;
    expect(made.content!.replace(/<[^>]*>/g, "")).toContain("ZZ Typed Name");
    expect(before).toContain("ZZ Tan Siti signs.");
  }, 180_000);

  // Regression: a company's name of 110 letters pushed Show out of its line and the page sideways.
  it("a long company name stays in its box, and Show in the line of the heading", async () => {
    const long = await now.t.company("ZZ UX TEST " + "Kopi Lane Harbour Trading ".repeat(4).trim() + " Pte. Ltd.");
    await now.t.address(long.id, { fullAddress: "1 ZZ Road" });
    await start([now.t.letter, now.t.consent], [long, now.t.companies[0]!]);
    for (const [width, height] of [[1440, 900], [720, 450], [390, 800], [360, 640]] as const) {
      await now.page.setViewport({ width, height });
      await wait(150);
      const at = await now.page.evaluate(() => {
        const rect = (name: string) => document.querySelector(name)!.getBoundingClientRect();
        const [fold, line, pick, head] = [rect(".overview-fold"), rect(".overview-line"), rect(".overview-line select"), rect(".overview-line h2")];
        return { sideways: document.documentElement.scrollWidth > innerWidth, isInside: pick.right <= line.right + 1 && fold.right <= line.right + 1, isBeside: fold.top < head.bottom && fold.bottom > head.top, isLow: rect(".overview-line .s").height <= 44 };
      });
      expect([width, at]).toEqual([width, { sideways: false, isInside: true, isBeside: true, isLow: true }]);
    }
  }, 120_000);
});
