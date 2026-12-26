// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { purgeDeletedBefore } from "@/server/recycle-bin/purge-deleted-before";
import { clearTemplates } from "@/server/templates/clear/clear-templates";
import { undoBinGroup } from "@/server/templates/clear/undo-bin-group";
import { createLibrarySection } from "@/server/templates/library/create-library-section";
import { listLibrarySections } from "@/server/templates/library/list-library-sections";
import { savePreset } from "@/server/templates/save-preset";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeClearFixture } from "./helpers/make-clear-fixture";
import { planClearing } from "./helpers/plan-clearing";

// What a clearing leaves of a set of templates kept under a name, and of a section whose name was given to another before Undo. Everything here is made up.
let t: Awaited<ReturnType<typeof makeClearFixture>>;
const made: string[] = [];
beforeEach(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeClearFixture("clearing-names");
  made.push(t.ws.id);
}, 60_000);
afterAll(async () => {
  for (const id of made) await deleteTestWorkspace(db, id);
});
const clear = async () => clearTemplates(t.owner, { go: await planClearing(t.owner, { templateIds: [t.byName.id] }), word: "REMOVE" });

describe("a preset and a clearing (integration)", () => {
  it("keeps its name and order, says which are in the bin, is whole again after Undo and holds what is left after a purge", async () => {
    const preset = (await savePreset(t.owner, { name: "ZZ UX TEST Preset", templateIds: [t.plain.id, t.byName.id, t.presetTemplate.id] })).value;
    const shown = async () => (await listGenerationSources(t.owner)).presets.find((one) => one.id === preset.id)!;
    const before = await shown();
    expect(before).toMatchObject({ templateIds: [t.plain.id, t.byName.id, t.presetTemplate.id], gone: [] });

    const moved = await clear();
    expect(await shown()).toEqual({ ...before, gone: [{ id: t.plain.id, name: t.plain.name, why: "bin" }, { id: t.presetTemplate.id, name: t.presetTemplate.name, why: "bin" }] });
    await undoBinGroup(t.owner, { groupId: moved.groupId });
    expect(await shown()).toEqual(before);

    await clear();
    await purgeDeletedBefore(t.owner, new Date(Date.now() + 1000));
    expect(await shown()).toEqual({ ...before, templateIds: [t.byName.id], gone: [] });
  }, 120_000);
});

describe("a section with the name of one in the recycle bin (integration)", () => {
  it("gets a reference of its own, and Undo gives the first one back as it was beside it", async () => {
    const add = () => createLibrarySection(t.owner, { name: "ZZ UX TEST Notice of meeting", category: "OTHER", wording: "ZZ first words", use: "required" });
    const first = await add();
    const letter = await t.template("ZZ UX TEST Meeting letter", t.doc("{{> " + first.name + "}}"));
    const before = await db.templatePartial.findUniqueOrThrow({ where: { id: first.id } });
    const moved = await clear();
    expect((await db.templatePartial.findUniqueOrThrow({ where: { id: first.id } })).deletedAt).not.toBeNull();

    const second = await add();
    expect(second.name).not.toBe(first.name);
    const secondRow = await db.templatePartial.findUniqueOrThrow({ where: { id: second.id } });
    const back = await undoBinGroup(t.owner, { groupId: moved.groupId });
    expect([back.others, back.missing]).toEqual([0, undefined]);
    expect(await db.templatePartial.findUniqueOrThrow({ where: { id: first.id } })).toEqual(before);
    expect(await db.templatePartial.findUniqueOrThrow({ where: { id: second.id } })).toEqual(secondRow);
    const listed = await listLibrarySections(t.owner);
    expect(listed.filter((one) => [first.id, second.id].includes(one.id))).toHaveLength(2);
    // The letter prints the first one still.
    await db.templatePartial.update({ where: { id: second.id }, data: { contentJson: t.doc("ZZ second words") as never } });
    const document = await db.generatedDocument.findUniqueOrThrow({ where: { id: (await t.make(letter.id)).documentId } });
    expect([document.content.includes("ZZ first words"), document.content.includes("ZZ second words")]).toEqual([true, false]);
  }, 120_000);
});
