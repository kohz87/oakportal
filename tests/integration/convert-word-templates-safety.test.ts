import "./load-test-env";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";
import { chromePath } from "@/lib/pdf/chrome-path";
import { withAdvisoryLock } from "@/lib/jobs/with-advisory-lock";
import { saveWizardDraft } from "@/server/generation/drafts/save-wizard-draft";
import { archiveTemplate } from "@/server/templates/archive-template";
import { replaceWordTemplateFile } from "@/server/templates/replace-word-template-file";
import { savePreset } from "@/server/templates/save-preset";
import { planTemplateSwitch } from "@/server/templates/switch/plan-template-switch";
import { switchTemplate } from "@/server/templates/switch/switch-template";
import type { PrintResult } from "@/lib/templates/oak-doc/to-tiptap/print-comparison-schema";
import type { ConvertStep, ReportLine } from "../../scripts/migration/convert-word/convert-report-types";
import { runConvertCommand } from "../../scripts/migration/convert-word/run-convert-command";
import { runConvertStep, type ConvertOptions } from "../../scripts/migration/convert-word/run-convert-step";
import { staffCtx } from "../../scripts/migration/convert-word/staff-ctx";
import { printableWord } from "../helpers/printable-word";
import { samePrint } from "../helpers/same-print";
import { wordSample } from "../helpers/word-sample";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRunWithSteps } from "./helpers/make-run-with-steps";
import { makeVaultUser } from "./helpers/make-vault-user";
import { storeWordTemplate } from "./helpers/store-word-template";

// What somebody does right after the script has looked at a template and before its transaction begins: at the moment the locks are taken.
const mocks = vi.hoisted(() => ({ meanwhile: null as null | (() => Promise<unknown>), print: null as PrintResult | null }));
// The two prints are not made here (tests/scripts/convert-word-prints-equal.test.ts does that): what the comparison finds is told.
vi.mock("../../scripts/migration/convert-word/compare-print", async (original) => {
  const real = await original<typeof import("../../scripts/migration/convert-word/compare-print")>();
  return { comparePrint: (...args: Parameters<typeof real.comparePrint>) => (mocks.print ? Promise.resolve(mocks.print) : real.comparePrint(...args)) };
});
vi.mock("@/server/templates/switch/lock-template-users", async (original) => {
  const real = await original<typeof import("@/server/templates/switch/lock-template-users")>();
  const lockTemplateUsers: typeof real.lockTemplateUsers = async (...args) => {
    const act = mocks.meanwhile;
    mocks.meanwhile = null;
    await act?.();
    return real.lockTemplateUsers(...args);
  };
  return { ...real, lockTemplateUsers };
});

const W = wordSample();
// A date control that prints the time too.
const TIMED = '<w:date><w:dateFormat w:val="dd MMMM yyyy HH:mm"/></w:date>';
const GRANTS: [string, PermissionAction][] = [
  ["templates", "CREATE"], ["templates", "READ"], ["templates", "UPDATE"], ["templates", "DELETE"], ["automations", "READ"], ["companies", "READ"], ["generation", "CREATE"], ["generation", "READ"], ["generation", "UPDATE"],
];
type User = Awaited<ReturnType<typeof makeVaultUser>>;

describe("the script that moves Word templates, when things are not as it left them", () => {
  const created: string[] = [];
  let folder = "";
  beforeAll(async () => {
    folder = await mkdtemp(join(tmpdir(), "zz-convert-"));
  });
  beforeEach(() => {
    Object.assign(mocks, { meanwhile: null, print: samePrint() });
  });
  afterAll(async () => {
    await rm(folder, { recursive: true, force: true });
    for (const id of created) await deleteTestWorkspace(db, id);
  });
  const person = async (label: string) => {
    const user = await makeVaultUser(label, GRANTS);
    created.push(user.workspaceId);
    return user;
  };
  const run = async (user: User, step: ConvertStep, options?: ConvertOptions) => (await runConvertStep(await staffCtx(user.workspaceId, user.userId), step, { ...(step === "apply" ? { comparePrint: true } : {}), ...options })).entries;
  const told = async (user: User, step: ConvertStep, options?: ConvertOptions) => (await run(user, step, options)).map((entry) => [entry.outcome, ...entry.codes]);
  const template = (id: string) => db.documentTemplate.findUniqueOrThrow({ where: { id } });
  const press = async (user: User, id: string) => switchTemplate(user.ctx, { templateId: id, stamp: (await planTemplateSwitch(user.ctx, id)).plan.stamp });
  const converted = async (user: User, bytes?: Uint8Array) => {
    const word = await storeWordTemplate(user, { bytes });
    const entry = (await run(user, "apply")).find((one) => one.wordTemplateId === word.id)!;
    return { word, madeId: entry.madeTemplateId! };
  };
  const never = (field: string): OakDocCondition => ({ field, operator: "equals", value: "Private limited" });
  const many = Object.fromEntries(Array.from({ length: 25 }, (_one, index) => ["c" + index, { field: "custom.q" + index, operator: "truthy" } as OakDocCondition]));

  // Fault 1: each of these was switched in by itself, because only missing parts and differing words were looked at.
  it.each<[string, string[], string, () => Promise<Uint8Array>]>([
    ["a date in a form Oakportal has not", ["WORDS_DIFFER", "PRINTS_DIFFERENTLY"], "A date prints in another form", () => W.file(W.p(W.field("custom.signed", "Signed", "", TIMED)))],
    ["small capitals", ["PRINTS_DIFFERENTLY"], "Small capitals print as full capitals", () => W.file(W.p(W.run("ZZ", "<w:smallCaps/>") + W.run(" small", "<w:smallCaps/>")))],
    ["a tab", ["PRINTS_DIFFERENTLY"], "A tab", () => W.file(W.p(W.run("ZZ") + "<w:r><w:tab/></w:r>" + W.run("ZZ"), '<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="5000"/></w:tabs>'))],
    ["a condition that never holds", ["PRINTS_DIFFERENTLY"], "compares printed words with a code", () => W.file(W.text("ZZ") + W.when("c", W.text("ZZ private")), { c: never("company.entityType") })],
    ["a value that is a question now", ["PRINTS_DIFFERENTLY"], "is a question now", () => W.file(W.p(W.field("system.documentNumber")))],
    ["more conditions than are tried", ["CONDITIONS_NOT_ALL_TRIED"], "could not be tried every way", () => W.file(Object.keys(many).map((name) => W.when(name, W.text("ZZ " + name))).join(""), many)],
  ])("holds %s, says what differs, and switches it only when a person approves that id", async (_what, codes, words, bytes) => {
    const user = await person("safe-hold");
    const { word, madeId } = await converted(user, await bytes());
    const [held] = await run(user, "switch");
    expect([held!.outcome, held!.codes]).toEqual(["HELD", codes]);
    expect(held!.differs.join(" ")).toContain(words);
    expect((await template(word.id)).isActive).toBe(true);
    await expect(run(user, "switch", { approved: [madeId, word.id] })).rejects.toThrow("Not one of those: " + word.id);
    expect((await template(word.id)).isActive).toBe(true);
    expect(await told(user, "switch", { approved: [madeId] })).toEqual([["SWITCHED", ...codes]]);
    expect((await template(madeId)).isActive).toBe(true);
  });

  it("switches by itself what prints the same: dates, capitals, lines, spacing, tables, resolutions and everybody in a post", async () => {
    const user = await person("safe-same");
    const line = '<w:pBdr><w:bottom w:val="single" w:sz="4" w:space="1" w:color="auto"/></w:pBdr>';
    const bytes = await W.file(
      W.p(W.field("custom.signed", "Signed · dd/MM/yyyy") + W.field("company.name", "Name · UPPERCASE")) + W.text("", line) + W.text("ZZ", '<w:spacing w:before="120" w:after="60" w:line="360" w:lineRule="auto"/>') + W.table([W.row([W.text("ZZ")])], false) +
        W.control("resolution.items", W.text("[Resolutions]")) + W.repeat("repeat.officers.secretary", W.p(W.field("officer.name"))),
    );
    const { madeId } = await converted(user, bytes);
    expect(await told(user, "switch")).toEqual([["SWITCHED"]]);
    expect((await template(madeId)).isActive).toBe(true);
  });

  it("an approval does not put aside a fact", async () => {
    const user = await person("safe-approve");
    const { word, madeId } = await converted(user, await W.file(W.p(W.field("custom.signed", "Signed", "", TIMED))));
    await db.documentTemplate.update({ where: { id: word.id }, data: { isActive: false } });
    expect(await told(user, "switch", { approved: [madeId] })).toEqual([["HELD", "WORDS_DIFFER", "PRINTS_DIFFERENTLY", "WORD_TEMPLATE_OFF"]]);
  });

  // Fault 2.
  it.each<[string, (user: User, wordId: string, madeId: string) => Promise<unknown>, boolean]>([
    ["its Word file is replaced", async (user, templateId) => replaceWordTemplateFile(user.ctx, { templateId, fileName: "ZZ.docx", bytes: await W.file(W.text("ZZ other")) }), true],
    ["it is moved to the bin", (user, wordId) => archiveTemplate(user.ctx, wordId), true],
    ["it is turned off", (user, wordId) => press(user, wordId), false],
    ["the version is moved to the bin", (user, _wordId, madeId) => archiveTemplate(user.ctx, madeId), true],
  ])("switches nothing when, while the script is at it, %s", async (_what, act, stillOn) => {
    const user = await person("safe-race");
    const { word, madeId } = await converted(user);
    mocks.meanwhile = () => act(user, word.id, madeId);
    expect((await told(user, "switch"))[0]![0]).toBe("FAILED");
    expect((await template(word.id)).isActive).toBe(stillOn);
    expect((await template(madeId)).isActive).toBe(false);
  });

  it.each<[string, (user: User, wordId: string, madeId: string) => Promise<unknown>, string[]]>([
    ["its Word file was replaced", async (user, templateId) => replaceWordTemplateFile(user.ctx, { templateId, fileName: "ZZ.docx", bytes: await W.file(W.text("ZZ other")) }), ["TO_CONVERT"]],
    ["it was moved to the bin", (user, wordId) => archiveTemplate(user.ctx, wordId), ["FAILED", "NOT_FOUND"]],
    ["it was turned off", (user, wordId) => press(user, wordId), ["HELD", "WORD_TEMPLATE_OFF"]],
    ["the version was edited", (_user, _wordId, madeId) => db.documentTemplate.update({ where: { id: madeId }, data: { version: 2 } }), ["HELD", "CHANGED_SINCE_CONVERTED"]],
  ])("looks at a template when its turn comes, not as it was when the run began: %s", async (_what, act, expected) => {
    const user = await person("safe-turn");
    const [first, second] = [await converted(user), await converted(user)];
    const write = async (line: ReportLine) => {
      if (line.line === "template" && line.wordTemplateId === first.word.id) await act(user, second.word.id, second.madeId);
    };
    expect(await told(user, "switch", { write })).toEqual([["SWITCHED"], expected]);
    expect((await template(second.madeId)).isActive).toBe(false);
  });

  // Fault 3.
  it("does not bin a Word template that somebody goes back to, or gives to a preset, at that moment", async () => {
    const user = await person("safe-remove");
    const { word } = await converted(user);
    await run(user, "switch");
    mocks.meanwhile = () => db.documentTemplatePreset.create({ data: { workspaceId: user.workspaceId, name: "ZZ", normalizedName: "zz", createdById: user.userId, items: { create: [{ templateId: word.id, displayOrder: 0 }] } } });
    expect(await told(user, "remove")).toEqual([["FAILED", "CONFLICT"]]);
    await db.documentTemplatePreset.deleteMany({ where: { workspaceId: user.workspaceId } });
    mocks.meanwhile = () => press(user, word.id);
    expect(await told(user, "remove")).toEqual([["FAILED", "CONFLICT"]]);
    expect(await template(word.id)).toMatchObject({ deletedAt: null, isActive: true });
  });

  // Fault 4.
  it("waits for an automation run under way, one that starts at that moment too, and tells of saved wizard drafts", async () => {
    const user = await person("safe-runs");
    const { word } = await converted(user);
    const form = await db.form.create({ data: { workspaceId: user.workspaceId, title: "ZZ", slug: "zz-" + user.workspaceId, publicId: "zz-" + user.workspaceId, status: "PUBLISHED" } });
    const start = async () => {
      const made = await makeRunWithSteps({ workspaceId: user.workspaceId, ownerId: user.userId, formId: form.id, subjectId: "zz", runStatus: "RUNNING", steps: [{ position: 0, actionType: "PREPARE_DOCUMENT", status: "PENDING" }] });
      await db.automationRun.update({ where: { id: made.runId }, data: { definition: { revision: 1, conditions: {}, steps: [{ position: 0, actionType: "PREPARE_DOCUMENT", config: { templateIds: [word.id], values: {} } }], skipReason: null } } });
      return made;
    };
    const open = await start();
    expect(await told(user, "switch")).toEqual([["HELD", "AUTOMATION_RUN"]]);
    await db.automationStepRun.updateMany({ where: { runId: open.runId }, data: { status: "SUCCEEDED" } });
    mocks.meanwhile = start;
    expect(await told(user, "switch")).toEqual([["FAILED", "CONFLICT"]]);
    await db.automationStepRun.updateMany({ where: { workspaceId: user.workspaceId }, data: { status: "SUCCEEDED" } });
    await saveWizardDraft(user.ctx, { state: { step: 1, templateIds: [word.id], companyIds: [], category: "", query: "", masterValues: {} } });
    expect((await run(user, "switch")).map((entry) => [entry.outcome, entry.warnings])).toEqual([["SWITCHED", ["WIZARD_DRAFT"]]]);
  });

  // Fault 5 and undo.
  const command = async (user: User, ...args: string[]) => {
    const lines: string[] = [];
    const code = await runConvertCommand(["--workspace", user.workspaceId, "--user", user.userId, ...args], (text) => lines.push(text));
    return { code, text: lines.join("\n"), lines };
  };

  it("writes the report as it goes, says each template in plain words, and never writes over a report", async () => {
    const user = await person("safe-report");
    const plain = await converted(user);
    const held = await converted(user, await W.file(W.p(W.run("ZZ secret") + W.field("custom.signed", "ZZ secret", "", TIMED))));
    const out = join(folder, "report-" + user.workspaceId);
    await expect(command(user, "--switch", "--out", join(folder, "nowhere", "f"))).rejects.toThrow("can't be written");
    expect((await template(plain.word.id)).isActive).toBe(true);
    const { code, text } = await command(user, "--switch", "--out", out);
    expect(code).toBe(0);
    const lines = (await readFile(out, "utf8")).trimEnd().split("\n").map((line) => JSON.parse(line) as ReportLine);
    expect(lines.map((line) => line.line)).toEqual(["run", "switching", "template", "template", "end"]);
    expect((await stat(out)).mode & 0o777).toBe(0o600);
    expect(text).toContain("2 of 2  HELD  Word template " + held.word.id + ", version " + held.madeId);
    expect(text).toContain("A date prints in another form: its own has more than day, month, year and weekday parts. Format: dd MMMM yyyy xxxxx");
    expect(text + JSON.stringify(lines)).not.toMatch(/secret|ZZ/);
    await expect(command(user, "--switch", "--out", out)).rejects.toThrow("an earlier report is needed");
  });

  it.runIf(existsSync(chromePath()) && spawnSync("soffice", ["--version"]).status === 0)("--compare-print prints both and says pages, shift and lines in numbers, without any wording, and changes nothing", async () => {
    const user = await person("safe-print");
    const same = await printableWord(W.text("ZZ secret") + W.p(W.field("company.name", "Name · UPPERCASE")));
    await storeWordTemplate(user, { bytes: same });
    await converted(user, same);
    mocks.print = null;
    const before = await db.documentTemplate.findMany({ where: { workspaceId: user.workspaceId }, orderBy: { id: "asc" } });
    const out = join(folder, "print-" + user.workspaceId);
    const { code, text } = await command(user, "--compare-print", "--out", out);
    expect(code).toBe(0);
    const says = text.split("\n").filter((line) => line.includes("Print, "));
    // One case for each of the two: nothing in this file may stay empty in a finished document.
    expect(says).toHaveLength(2);
    for (const line of says) expect(line).toMatch(/^ {4}Print, [a-z ]+: pages 1 in Word and 1 in Oakportal, largest shift 0(\.\d+)? mm, 0 of 2 lines differ$/);
    expect(text + (await readFile(out, "utf8"))).not.toMatch(/secret|ZZ/);
    expect(text).not.toContain("page margins");
    expect(await db.documentTemplate.findMany({ where: { workspaceId: user.workspaceId }, orderBy: { id: "asc" } })).toEqual(before);
  }, 60_000);

  it("a report that can't be written stops the run before the next change", async () => {
    const user = await person("safe-disk");
    const [first, second] = [await converted(user), await converted(user)];
    const write = async (line: ReportLine) => {
      if (line.line === "switching" && line.wordTemplateId === second.word.id) throw new Error("ZZ disk full");
    };
    await expect(run(user, "switch", { write })).rejects.toThrow("ZZ disk full");
    expect([(await template(first.word.id)).isActive, (await template(second.word.id)).isActive]).toEqual([false, true]);
  });

  it("an undo puts back what one report switched, links and all, and leaves what was changed since", async () => {
    const user = await person("safe-undo");
    const [before, back, edited, binned] = [await converted(user), await converted(user), await converted(user), await converted(user)];
    await press(user, before.madeId);
    await savePreset(user.ctx, { name: "ZZ pack", templateIds: [back.word.id] });
    const out = join(folder, "undo-" + user.workspaceId);
    await command(user, "--switch", "--out", out);
    await db.documentTemplate.update({ where: { id: edited.madeId }, data: { version: { increment: 1 } } });
    await archiveTemplate(user.ctx, binned.word.id);
    // Cut off right after the last switch, the report still knows of it: its line comes first.
    const cut = join(folder, "cut-" + user.workspaceId);
    const rows = (await readFile(out, "utf8")).split("\n");
    await writeFile(cut, rows.slice(0, rows.findLastIndex((row) => row.includes('"switching"')) + 1).join("\n") + '\n{"line":"templ');

    const { code, text } = await command(user, "--undo", cut);
    expect(code).toBe(0);
    expect(text).toContain("CHANGED_SINCE_SWITCHED");
    expect(text).toContain("WORD_TEMPLATE_IN_BIN");
    const on = async (pair: { word: { id: string }; madeId: string }) => [(await template(pair.word.id)).isActive, (await template(pair.madeId)).isActive];
    expect([await on(before), await on(back), await on(edited), await on(binned)]).toEqual([[false, true], [true, false], [false, true], [false, true]]);
    expect((await db.documentTemplatePresetItem.findFirstOrThrow({ where: { workspaceId: user.workspaceId } })).templateId).toBe(back.word.id);
    // Once more changes nothing.
    expect((await command(user, "--undo", cut)).text).toContain("ON_WORD  Word template " + back.word.id);

    const other = await person("safe-undo-other");
    await expect(command(other, "--undo", cut)).rejects.toThrow("another workspace");
    await writeFile(cut, '{"line":"run","workspaceId":"' + user.workspaceId + '","step":"apply"}\n');
    await expect(command(user, "--undo", cut)).rejects.toThrow("--switch run");
    await writeFile(cut, rows[0] + "\n{broken\n" + rows.slice(1).join("\n"));
    await expect(command(user, "--undo", cut)).rejects.toThrow("Line 2");
  });

  it("an undo waits for a run that uses the version, and for nobody changing it at that moment", async () => {
    const user = await person("safe-undo-race");
    const { word, madeId } = await converted(user);
    const lines: ReportLine[] = [];
    await run(user, "switch", { write: async (line) => void lines.push(line) });
    const undo = lines.flatMap((line) => (line.line === "switching" ? [line] : []));
    mocks.meanwhile = () => db.documentTemplate.update({ where: { id: madeId }, data: { version: { increment: 1 } } });
    expect(await told(user, "undo", { undo })).toEqual([["FAILED", "CONFLICT"]]);
    expect(await told(user, "undo", { undo })).toEqual([["HELD", "CHANGED_SINCE_SWITCHED"]]);
    expect((await template(word.id)).isActive).toBe(false);
  });

  // Faults 7 and 8.
  it("a version of an earlier converter has its own code, and is made again only when asked and untouched", async () => {
    const user = await person("safe-older");
    const [untouched, edited] = [await converted(user), await converted(user)];
    for (const { madeId } of [untouched, edited]) {
      const row = await db.documentTemplateVersion.findFirstOrThrow({ where: { templateId: madeId } });
      const { converter, ...older } = row.details as Record<string, never>;
      expect(converter).toBeGreaterThan(1);
      await db.documentTemplateVersion.update({ where: { id: row.id }, data: { details: older } });
    }
    await db.documentTemplate.update({ where: { id: edited.madeId }, data: { version: 2 } });
    const both = [["HELD", "MADE_BY_OLDER_CONVERTER"], ["HELD", "MADE_BY_OLDER_CONVERTER", "CHANGED_SINCE_CONVERTED"]];
    expect(await told(user, "apply")).toEqual(both);
    expect(await told(user, "switch", { approved: [untouched.madeId] })).toEqual(both);
    expect(await told(user, "apply", { again: true })).toEqual([["CONVERTED"], both[1]]);
    expect((await told(user, "apply", { again: true }))[0]).toEqual(["TO_SWITCH"]);
    expect(await db.documentTemplate.count({ where: { workspaceId: user.workspaceId } })).toBe(5);
    expect((await told(user, "switch"))[0]).toEqual(["SWITCHED"]);
  });

  // Fault 11.
  it("switches no version whose print was not compared, could not be, or differs, unless a person approves that one", async () => {
    const user = await person("safe-unprinted");
    const word = await storeWordTemplate(user);
    const madeBy = async (options: ConvertOptions) => (await run(user, "apply", options))[0]!;
    // Made without a print: held, and made again only with one.
    const bare = await madeBy({ comparePrint: false });
    expect([bare.outcome, bare.codes]).toEqual(["CONVERTED", ["PRINT_NOT_COMPARED"]]);
    expect(await told(user, "apply", { again: true, comparePrint: false })).toEqual([["HELD", "PRINT_NOT_COMPARED"]]);
    for (const print of [{ problem: "NO_CHROME" }, samePrint({ differ: 1 }), samePrint({ drawn: 1 }), samePrint({ madePages: 2 })] as PrintResult[]) {
      mocks.print = print;
      const code = "cases" in print ? "PRINT_DIFFERS" : "PRINT_NOT_COMPARED";
      await db.documentTemplate.deleteMany({ where: { workspaceId: user.workspaceId, id: { not: word.id } } });
      expect((await madeBy({})).codes).toEqual([code]);
      expect(await told(user, "switch")).toEqual([["HELD", code]]);
    }
    expect((await template(word.id)).isActive).toBe(true);
    const [held] = await run(user, "switch");
    expect(await told(user, "switch", { approved: [held!.madeTemplateId!] })).toEqual([["SWITCHED", "PRINT_DIFFERS"]]);
  });

  // The second that may wait.
  it("bins no Word template whose version an earlier converter made, and makes no other of it", async () => {
    const user = await person("safe-older-remove");
    const { word, madeId } = await converted(user);
    await run(user, "switch");
    const row = await db.documentTemplateVersion.findFirstOrThrow({ where: { templateId: madeId, reason: "converted" } });
    await db.documentTemplateVersion.update({ where: { id: row.id }, data: { details: { ...(row.details as object), converter: 1 } } });
    for (const [step, options] of [["remove", {}], ["apply", { again: true }]] as const) expect(await told(user, step, options)).toEqual([["REPLACED", "MADE_BY_OLDER_CONVERTER"]]);
    expect((await template(word.id)).deletedAt).toBeNull();
    expect(await db.documentTemplate.count({ where: { workspaceId: user.workspaceId } })).toBe(2);
  });

  it("a version in the bin is a no: no other is made or switched in", async () => {
    const user = await person("safe-binned");
    const { madeId } = await converted(user);
    await archiveTemplate(user.ctx, madeId);
    for (const step of ["apply", "switch"] as const) expect(await told(user, step, step === "apply" ? { again: true } : { approved: [madeId] })).toEqual([["HELD", "VERSION_IN_BIN"]]);
    expect(await db.documentTemplate.count({ where: { workspaceId: user.workspaceId } })).toBe(2);
  });

  it("refuses while another run is at work in the workspace", async () => {
    const user = await person("safe-two");
    await storeWordTemplate(user);
    const held = await withAdvisoryLock("convert-word-templates:" + user.workspaceId, () => run(user, "apply").then(() => "ran", (err: Error) => err.message));
    expect(held).toEqual({ ran: true, value: expect.stringContaining("Another run of this script") });
    expect(await db.documentTemplate.count({ where: { workspaceId: user.workspaceId } })).toBe(1);
  });
});
