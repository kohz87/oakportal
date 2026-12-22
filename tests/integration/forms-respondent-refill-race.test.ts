import "./load-test-env";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { refillRespondentNames } from "@/server/forms/refill-respondent-names";
import { RenamingUnfinishedError } from "@/server/forms/renaming-unfinished-error";
import { saveFormSettings } from "@/server/forms/save-form-settings";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResponseFixture } from "./helpers/make-response-fixture";

// Made-up data only (ZZ UX TEST). What happens when a row changes, or the write fails, between the refill reading it and writing its name.
const race = vi.hoisted(() => ({ beforeWrite: null as null | (() => Promise<unknown>) }));
vi.mock("@/lib/db/scoped", async (original) => {
  const real = await original<typeof import("@/lib/db/scoped")>();
  return {
    getScopedDb: (...args: Parameters<typeof real.getScopedDb>) => {
      const scoped = real.getScopedDb(...args);
      return new Proxy(scoped, {
        get(target, key) {
          const value = Reflect.get(target, key) as unknown;
          if (key !== "$transaction") return value;
          return async (work: unknown) => {
            // The list form is the batch of name writes.
            if (Array.isArray(work)) await race.beforeWrite?.();
            return (value as (input: unknown) => Promise<unknown>).call(target, work);
          };
        },
      });
    },
  };
});

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});
afterEach(() => {
  race.beforeWrite = null;
});

describe("refillRespondentNames while a draft is being submitted", () => {
  it("passes over the draft that has gone and renames the rest", async () => {
    const fx = await makeResponseFixture("nf15-race");
    workspaces.push(fx.workspaceId);
    await db.form.update({ where: { id: fx.formId }, data: { settings: { respondent: { nameFieldKeys: ["name"] } } } });
    const draft = (name: string) =>
      db.formDraft.create({
        data: { workspaceId: fx.workspaceId, formId: fx.formId, draftTokenHash: "h-race-" + name, draftTokenEncrypted: "x", answers: { name }, expiresAt: new Date(Date.now() + 86_400_000) },
      });
    const gone = await draft("ZZ UX TEST Gone");
    const stays = await draft("ZZ UX TEST Stays");
    race.beforeWrite = () => db.formDraft.deleteMany({ where: { id: gone.id } });

    expect(await refillRespondentNames(fx.staff.ctx, fx.formId)).toBe(1);
    expect((await db.formDraft.findUniqueOrThrow({ where: { id: stays.id } })).respondentName).toBe("ZZ UX TEST Stays");
  });

  it("keeps the name of a draft saved between the read and the write", async () => {
    const fx = await makeResponseFixture("nf15-race-save");
    workspaces.push(fx.workspaceId);
    await db.form.update({ where: { id: fx.formId }, data: { settings: { respondent: { nameFieldKeys: ["name"] } } } });
    const draft = await db.formDraft.create({
      data: { workspaceId: fx.workspaceId, formId: fx.formId, draftTokenHash: "h-race-save-" + fx.formId, draftTokenEncrypted: "x", answers: { name: "ZZ UX TEST Before" }, expiresAt: new Date(Date.now() + 86_400_000) },
    });
    race.beforeWrite = () => db.formDraft.update({ where: { id: draft.id }, data: { respondentName: "ZZ UX TEST After", lastSavedAt: new Date(Date.now() + 1000) } });

    expect(await refillRespondentNames(fx.staff.ctx, fx.formId)).toBe(0);
    expect((await db.formDraft.findUniqueOrThrow({ where: { id: draft.id } })).respondentName).toBe("ZZ UX TEST After");
  });
});

describe("a renaming that fails after the settings are stored", () => {
  it("says so, and saving again finishes it, also when the choice was cleared", async () => {
    const fx = await makeResponseFixture("nf15-fail");
    workspaces.push(fx.workspaceId);
    const response = await fx.addResponse({ answers: { name: "ZZ UX TEST Lim" }, respondentName: null });
    const choose = (keys: string[]) => saveFormSettings(fx.staff.ctx, { formId: fx.formId, patch: { respondent: { nameFieldKeys: keys } } });
    const nameOf = async () => (await db.formSubmission.findUniqueOrThrow({ where: { id: response.id } })).respondentName;
    const stored = async () => (await db.form.findUniqueOrThrow({ where: { id: fx.formId } })).settings;
    const fail = () => Promise.reject(new Error("ZZ UX TEST write failed"));
    const message = "Saved, but not every response was renamed. Save again to finish.";

    race.beforeWrite = fail;
    // The type, not only the text: the action refreshes the card for this error alone.
    await expect(choose(["name"])).rejects.toBeInstanceOf(RenamingUnfinishedError);
    expect(await stored()).toMatchObject({ respondent: { nameFieldKeys: ["name"] } });
    race.beforeWrite = null;
    await choose(["name"]);
    expect(await nameOf()).toBe("ZZ UX TEST Lim");

    race.beforeWrite = fail;
    await expect(choose([])).rejects.toThrow(message);
    await expect(choose([])).rejects.toThrow(message);
    race.beforeWrite = null;
    await choose([]);
    expect(await nameOf()).toBeNull();
    expect(await stored()).toEqual({ respondent: { nameFieldKeys: [] } });
  });

  it("leaves the unfinished list of a choice saved while this one was running", async () => {
    const fx = await makeResponseFixture("nf15-race-choice");
    workspaces.push(fx.workspaceId);
    await db.form.update({ where: { id: fx.formId }, data: { settings: { respondent: { nameFieldKeys: ["name"], renamingFrom: [] } } } });
    await fx.addResponse({ answers: { name: "ZZ UX TEST Lim" }, respondentName: null });
    const newer = { respondent: { nameFieldKeys: ["email"], renamingFrom: [["name"]] } };
    race.beforeWrite = () => db.form.update({ where: { id: fx.formId }, data: { settings: newer } });

    await refillRespondentNames(fx.staff.ctx, fx.formId);
    expect((await db.form.findUniqueOrThrow({ where: { id: fx.formId } })).settings).toEqual(newer);
  });
});
