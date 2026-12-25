import "./load-test-env";
import { createHash } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { archiveTemplate } from "@/server/templates/archive-template";
import { closeOlderConversion } from "@/server/templates/convert-word/close-older-conversion";
import { convertWordTemplate } from "@/server/templates/convert-word/convert-word-template";
import { findOlderConversions } from "@/server/templates/convert-word/find-older-conversions";
import { getConversion } from "@/server/templates/convert-word/get-conversion";
import { readOlderConversion } from "@/server/templates/convert-word/read-older-conversion";
import { planTemplateSwitch } from "@/server/templates/switch/plan-template-switch";
import { switchTemplate } from "@/server/templates/switch/switch-template";
import { updateTemplate } from "@/server/templates/update-template";
import { restoreTemplateVersion } from "@/server/templates/versions/restore-template-version";
import { wordSample } from "../helpers/word-sample";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

vi.mock("@/lib/pdf/convert-docx-to-pdf", () => ({ convertDocxToPdf: async () => ({ kind: "unavailable" }) }));

const W = wordSample();
const file = await W.file(W.p(W.field("company.name")));
const TEMPLATES: [string, PermissionAction][] = [["templates", "CREATE"], ["templates", "READ"], ["templates", "UPDATE"], ["templates", "DELETE"]];
const BIN: [string, PermissionAction][] = [["bin", "READ"], ["bin", "UPDATE"]];

describe("templates an older converter made from Word", () => {
  const created: string[] = [];
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });
  type User = Awaited<ReturnType<typeof makeVaultUser>>;
  const person = async (label: string, grants = [...TEMPLATES, ...BIN]) => {
    const user = await makeVaultUser(label, grants);
    created.push(user.workspaceId);
    return user;
  };
  // converter: null for one from before the number was kept.
  const age = async (templateId: string, converter: number | null) => {
    const row = await db.documentTemplateVersion.findFirstOrThrow({ where: { templateId, reason: "converted" } });
    const { converter: _now, ...details } = row.details as Record<string, never>;
    await db.documentTemplateVersion.update({ where: { id: row.id }, data: { details: converter === null ? details : { ...details, converter } } });
  };
  const press = async (user: User, id: string) => switchTemplate(user.ctx, { templateId: id, stamp: (await planTemplateSwitch(user.ctx, id)).plan.stamp });
  const older = async (user: User, converter: number | null = 2) => {
    const storageKey = user.workspaceId + "/templates/oakdoc/" + Math.random().toString(36).slice(2) + ".docx";
    await getStorageProvider().put(storageKey, file);
    const oakDoc = { storageKey, sha256: createHash("sha256").update(file).digest("hex"), fileName: "ZZ.docx", fileSize: file.byteLength, fieldTags: ["company.name"], unsupportedTags: [], schemaVersion: 1 };
    const word = await db.documentTemplate.create({ data: { workspaceId: user.workspaceId, name: "ZZ UX TEST Word", category: "LETTER", content: "", contentJson: { oakDoc, oakDocPartials: [] }, createdById: user.userId } });
    const made = await convertWordTemplate(user.ctx, word.id);
    await press(user, made.id);
    await age(made.id, converter);
    return { word, id: made.id };
  };
  const read = async (user: User, id: string) => readOlderConversion(user.ctx, id, (await getConversion(user.ctx, id))!);
  const save = async (user: User, id: string) => {
    const { name, contentJson } = await db.documentTemplate.findUniqueOrThrow({ where: { id } });
    await updateTemplate(user.ctx, id, { name, category: "LETTER", pageSize: "A4", contentJson });
  };
  const version = async (id: string) => (await db.documentTemplate.findUniqueOrThrow({ where: { id } })).version;

  it("say what can be done: convert again, restore first, by hand, or take the newer one", async () => {
    const user = await person("older-way");
    const { word, id } = await older(user);
    const way = async (who = user) => (await read(who, id))?.way;
    expect(await way()).toEqual({ kind: "word", id: word.id });

    const second = await convertWordTemplate(user.ctx, word.id);
    expect(await way()).toEqual({ kind: "newer", id: second.id, name: second.name, isActive: false });
    // One in use goes before one that is only newer, and another old one is no way out.
    const third = await convertWordTemplate(user.ctx, word.id);
    await press(user, second.id);
    expect(await way()).toEqual({ kind: "newer", id: second.id, name: second.name, isActive: true });
    await archiveTemplate(user.ctx, third.id);
    await age(second.id, 2);
    expect(await way()).toEqual({ kind: "word", id: word.id });

    await archiveTemplate(user.ctx, word.id);
    expect(await way()).toEqual({ kind: "bin", mayRestore: true });
    await db.documentTemplate.delete({ where: { id: word.id } });
    expect(await way()).toEqual({ kind: "gone" });
  });

  it("offer to restore only to people who may, and say nothing to those who may not convert", async () => {
    const user = await person("older-rights", TEMPLATES);
    const { word, id } = await older(user);
    await archiveTemplate(user.ctx, word.id);
    expect((await read(user, id))!.way).toEqual({ kind: "bin", mayRestore: false });
    const conversion = (await getConversion(user.ctx, id))!;
    expect(await readOlderConversion({ ...user.ctx, actor: "agent" }, id, conversion)).toBeNull();
    const reader = await person("older-reader", [["templates", "READ"]]);
    expect(await readOlderConversion(reader.ctx, id, conversion)).toBeNull();
  });

  it.each([[null, true], [1, true], [2, true], [3, false], [8, false]])("made by converter %s are among them: %s", async (converter, among) => {
    const user = await person("older-number");
    const { id } = await older(user, converter);
    expect([...(await findOlderConversions(user.ctx, { isActive: true })).keys()]).toEqual(among ? [id] : []);
    expect((await read(user, id)) !== null).toBe(among);
  });

  it("are listed while they are in use, in their own workspace", async () => {
    const user = await person("older-list");
    const { word, id } = await older(user);
    const second = await convertWordTemplate(user.ctx, word.id);
    const listed = async (who = user) => [...(await findOlderConversions(who.ctx, { isActive: true })).keys()];
    expect(await listed()).toEqual([id]);
    expect(await listed(await person("older-list-other"))).toEqual([]);
    await press(user, second.id);
    expect(await listed()).toEqual([]);
  });

  it("are closed by a person who corrected them, once saved, until an earlier version is put back", async () => {
    const user = await person("older-close");
    const { id } = await older(user);
    const close = async (who = user) => closeOlderConversion(who.ctx, { templateId: id, seenVersion: await version(id) });
    expect((await read(user, id))!.edited).toBe(false);
    await expect(close()).rejects.toThrow("save it first");
    await save(user, id);
    expect((await read(user, id))!.edited).toBe(true);
    await expect(close(await person("older-close-other"))).rejects.toBeInstanceOf(NotFoundError);
    await expect(close(await person("older-close-reader", [["templates", "READ"], ["templates", "CREATE"]]))).rejects.toBeInstanceOf(PermissionError);
    await expect(closeOlderConversion({ ...user.ctx, actor: "agent" }, { templateId: id, seenVersion: await version(id) })).rejects.toBeInstanceOf(PermissionError);
    await expect(closeOlderConversion(user.ctx, { templateId: id, seenVersion: (await version(id)) - 1 })).rejects.toThrow();
    const text = (await db.documentTemplate.findUniqueOrThrow({ where: { id } })).contentJson;
    const done = await close();
    expect([done.version, (await db.documentTemplate.findUniqueOrThrow({ where: { id } })).contentJson]).toEqual([await version(id), text]);
    expect([await read(user, id), (await findOlderConversions(user.ctx, { isActive: true })).size]).toEqual([null, 0]);
    expect(await db.auditLog.count({ where: { workspaceId: user.workspaceId, action: "TEMPLATE_CONVERSION_CHECKED", resourceId: id } })).toBe(1);
    await save(user, id);
    expect(await read(user, id)).toBeNull();
    await restoreTemplateVersion(user.ctx, { templateId: id, version: 1 });
    expect((await read(user, id))!.edited).toBe(false);
  });
});
