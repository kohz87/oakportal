import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { createPartial } from "@/server/templates/create-partial";
import { getPartial } from "@/server/templates/get-partial";
import { getPartialDraft } from "@/server/templates/get-partial-draft";
import { savePartialDraft } from "@/server/templates/save-partial-draft";
import { updatePartial } from "@/server/templates/update-partial";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "DELETE"][] = [
  ["partials", "CREATE"],
  ["partials", "READ"],
  ["partials", "UPDATE"],
];

const doc = (text: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });

describe("partial saves that send no wording keep the wording that exists", () => {
  // The same input without contentJson: the form's Save posts no wording when the editor was never filled in.
  const noDoc = { name: "scope", displayName: "Scope of work", category: "AGREEMENT" };

  async function publishedPartial(label: string) {
    const user = await makeVaultUser(label, GRANTS);
    const created = (await createPartial(user.ctx, { ...noDoc, contentJson: doc("Published wording.") })).value;
    return { user, id: created.id };
  }

  it("a draft save with no wording starts from the published wording", async () => {
    const { user, id } = await publishedPartial("partial-draft-start");
    await savePartialDraft(user.ctx, id, noDoc);
    expect(JSON.stringify((await getPartialDraft(user.ctx, id))?.contentJson)).toContain("Published wording.");
  });

  it("a later draft save with no wording keeps the draft wording and takes the new name", async () => {
    const { user, id } = await publishedPartial("partial-draft-keep");
    await savePartialDraft(user.ctx, id, { ...noDoc, contentJson: doc("Draft wording.") });
    await savePartialDraft(user.ctx, id, { ...noDoc, displayName: "Renamed" });
    const draft = await getPartialDraft(user.ctx, id);
    expect(JSON.stringify(draft?.contentJson)).toContain("Draft wording.");
    expect(draft?.displayName).toBe("Renamed");
  });

  it("publishing with no wording publishes the draft wording and clears the draft", async () => {
    const { user, id } = await publishedPartial("partial-publish-draft");
    await savePartialDraft(user.ctx, id, { ...noDoc, contentJson: doc("Draft wording.") });
    await updatePartial(user.ctx, id, noDoc);
    const published = await getPartial(user.ctx, id);
    expect(published.content).toContain("Draft wording.");
    expect(published.version).toBe(2);
    expect(await db.templatePartialDraft.count({ where: { partialId: id } })).toBe(0);
  });

  it("publishing with no wording and no draft keeps the published wording", async () => {
    const { user, id } = await publishedPartial("partial-publish-keep");
    await updatePartial(user.ctx, id, noDoc);
    expect((await getPartial(user.ctx, id)).content).toContain("Published wording.");
  });
});
