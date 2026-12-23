import "./load-test-env";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { COMPARISON_VERSION } from "@/lib/templates/oak-doc/to-tiptap/comparison-version";
import { CONVERTER_VERSION } from "@/lib/templates/oak-doc/to-tiptap/converter-version";
import type { PrintResult } from "@/lib/templates/oak-doc/to-tiptap/print-comparison-schema";
import { convertWordTemplate } from "@/server/templates/convert-word/convert-word-template";
import { replaceWordTemplateFile } from "@/server/templates/replace-word-template-file";
import { planTemplateSwitch } from "@/server/templates/switch/plan-template-switch";
import { switchTemplate } from "@/server/templates/switch/switch-template";
import type { ConvertStep } from "../../scripts/migration/convert-word/convert-report-types";
import { runConvertStep, type ConvertOptions } from "../../scripts/migration/convert-word/run-convert-step";
import { staffCtx } from "../../scripts/migration/convert-word/staff-ctx";
import { samePrint } from "../helpers/same-print";
import { wordSample } from "../helpers/word-sample";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";
import { storeWordTemplate } from "./helpers/store-word-template";

// What the comparison of the two prints finds is told, not made.
const mocks = vi.hoisted(() => ({ print: null as PrintResult | null }));
vi.mock("../../scripts/migration/convert-word/compare-print", () => ({ comparePrint: () => Promise.resolve(mocks.print) }));

const W = wordSample();
const GRANTS: [string, PermissionAction][] = [["templates", "CREATE"], ["templates", "READ"], ["templates", "UPDATE"], ["templates", "DELETE"], ["automations", "READ"], ["companies", "READ"]];
type User = Awaited<ReturnType<typeof makeVaultUser>>;

describe("which Word templates the script moves to the recycle bin, and which comparisons it believes", () => {
  const created: string[] = [];
  beforeEach(() => {
    mocks.print = samePrint();
  });
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });
  const person = async (label: string) => {
    const user = await makeVaultUser(label, GRANTS);
    created.push(user.workspaceId);
    return user;
  };
  const told = async (user: User, step: ConvertStep, options?: ConvertOptions) =>
    (await runConvertStep(await staffCtx(user.workspaceId, user.userId), step, { ...(step === "apply" ? { comparePrint: true } : {}), ...options })).entries.map((entry) => [entry.outcome, ...entry.codes]);
  const converted = async (user: User) => {
    const word = await storeWordTemplate(user);
    await told(user, "apply");
    const row = await db.documentTemplateVersion.findFirstOrThrow({ where: { workspaceId: user.workspaceId, reason: "converted" } });
    return { word, madeId: row.templateId, rowId: row.id, details: row.details as object };
  };
  const press = async (user: User, id: string) => switchTemplate(user.ctx, { templateId: id, stamp: (await planTemplateSwitch(user.ctx, id)).plan.stamp });
  const edit = (id: string) => db.documentTemplate.update({ where: { id }, data: { version: { increment: 1 } } });
  const otherFile = async (user: User, templateId: string) => replaceWordTemplateFile(user.ctx, { templateId, fileName: "ZZ.docx", bytes: await W.file(W.text("ZZ other")) });
  const isBinned = async (id: string) => (await db.documentTemplate.findUniqueOrThrow({ where: { id } })).deletedAt !== null;

  // Fault 3 of the review of round 2.
  it.each<[string, string[], (user: User, wordId: string, madeId: string) => Promise<unknown>]>([
    ["its file was replaced before somebody pressed the switch", ["WORD_FILE_REPLACED"], async (user, wordId, madeId) => { await otherFile(user, wordId); await press(user, madeId); }],
    ["it was changed itself after the switch", ["WORD_TEMPLATE_CHANGED"], async (user, wordId) => { await told(user, "switch"); await edit(wordId); }],
    ["the version was edited before it was in use", ["CHANGED_SINCE_CONVERTED"], async (user, _wordId, madeId) => { await edit(madeId); await press(user, madeId); }],
    ["the version was edited after somebody went back, and is in use again", ["CHANGED_SINCE_CONVERTED"], async (user, wordId, madeId) => { await press(user, madeId); await press(user, wordId); await edit(madeId); await press(user, madeId); }],
  ])("keeps one when %s", async (_what, codes, act) => {
    const user = await person("remove-keep");
    const { word, madeId } = await converted(user);
    await act(user, word.id, madeId);
    expect(await told(user, "remove")).toEqual([["REPLACED", ...codes]]);
    expect(await isBinned(word.id)).toBe(false);
  });

  it("keeps one whose version was made and switched on screen, where nobody compares the prints", async () => {
    const user = await person("remove-screen");
    const word = await storeWordTemplate(user);
    const made = await convertWordTemplate(user.ctx, word.id);
    await press(user, made.id);
    expect(await told(user, "remove")).toEqual([["REPLACED", "PRINT_NOT_COMPARED"]]);
    expect(await isBinned(word.id)).toBe(false);
  });

  it("bins one whose version was edited while it was in use: the person who uses it wants it so", async () => {
    const user = await person("remove-edited");
    const { word, madeId } = await converted(user);
    await told(user, "switch");
    await edit(madeId);
    expect(await told(user, "remove")).toEqual([["REMOVED"]]);
    expect(await isBinned(word.id)).toBe(true);
  });

  it("bins one whose version differs only when a person approved that with the switch, and keeps what they approved", async () => {
    const user = await person("remove-approved");
    mocks.print = { ...samePrint({ differ: 1 }), unprinted: 1 } as PrintResult;
    const codes = ["PRINT_DIFFERS", "CONDITION_NOT_PRINTED"];
    const { word, madeId } = await converted(user);
    await press(user, madeId);
    expect(await told(user, "remove")).toEqual([["REPLACED", ...codes]]);
    await press(user, word.id);
    expect(await told(user, "switch", { approved: [madeId] })).toEqual([["SWITCHED", ...codes, "WENT_BACK_TO_WORD"]]);
    const record = await db.documentTemplateVersion.findFirstOrThrow({ where: { templateId: madeId, reason: "switched_on" }, orderBy: { version: "desc" } });
    expect(record.details).toMatchObject({ approved: [...codes, "WENT_BACK_TO_WORD"] });
    expect(await told(user, "remove")).toEqual([["REMOVED"]]);
    expect(await isBinned(word.id)).toBe(true);
  });

  // Fault 4 of the review of round 4.
  it("believes an approval only for the version of the Word template it was given for", async () => {
    const user = await person("remove-approved-then");
    const { word, madeId } = await converted(user);
    await edit(word.id);
    expect(await told(user, "switch", { approved: [madeId] })).toEqual([["SWITCHED", "WORD_TEMPLATE_CHANGED"]]);
    await edit(word.id);
    expect(await told(user, "remove")).toEqual([["REPLACED", "WORD_TEMPLATE_CHANGED"]]);
    expect(await isBinned(word.id)).toBe(false);
    await db.documentTemplate.update({ where: { id: word.id }, data: { version: { decrement: 1 } } });
    expect(await told(user, "remove")).toEqual([["REMOVED"]]);
  });

  // Fault 4.
  it.each([["an earlier", COMPARISON_VERSION - 1], ["a later", COMPARISON_VERSION + 1], ["a nameless", undefined]])("does not believe a result of %s comparison, whoever approves it, and makes it again only with a print", async (_what, comparison) => {
    const user = await person("remove-compared");
    const { word, rowId, madeId, details } = await converted(user);
    const old = () => db.documentTemplateVersion.update({ where: { id: rowId }, data: { details: JSON.parse(JSON.stringify({ ...details, print: { ...samePrint({ differ: 1 }), comparison } })) } });
    await old();
    const held = [["HELD", "COMPARED_BY_OTHER_VERSION"]];
    expect(await told(user, "switch", { approved: [madeId] })).toEqual(held);
    expect(await told(user, "apply")).toEqual(held);
    expect(await told(user, "apply", { again: true, comparePrint: false })).toEqual(held);
    expect(await told(user, "apply", { again: true })).toEqual([["CONVERTED"]]);
    expect(await told(user, "switch")).toEqual([["SWITCHED"]]);
    expect(await isBinned(word.id)).toBe(false);
  });

  it("bins nothing on a result or a version of another program than this one", async () => {
    const user = await person("remove-other");
    const { rowId, details } = await converted(user);
    await told(user, "switch");
    const now = (other: object) => db.documentTemplateVersion.update({ where: { id: rowId }, data: { details: JSON.parse(JSON.stringify({ ...details, ...other })) } });
    await now({ print: { ...samePrint(), comparison: COMPARISON_VERSION + 1 } });
    expect(await told(user, "remove")).toEqual([["REPLACED", "COMPARED_BY_OTHER_VERSION"]]);
    await now({ converter: CONVERTER_VERSION + 1 });
    expect(await told(user, "remove")).toEqual([["REPLACED", "MADE_BY_OLDER_CONVERTER"]]);
  });
});
