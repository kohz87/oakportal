import "./load-test-env";
import { mkdtemp, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { runClearCommand } from "../../scripts/setup/clear-templates/run-clear-command";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeClearFixture } from "./helpers/make-clear-fixture";
import { makeDump, type DumpOptions } from "./helpers/make-dump";

const DATABASE = "zz_ux_test";
type Fixture = Awaited<ReturnType<typeof makeClearFixture>>;

describe("the script that clears templates", () => {
  const created: string[] = [];
  let folder = "";
  let files = 0;
  beforeAll(async () => {
    folder = await mkdtemp(join(tmpdir(), "zz-ux-test-clear-"));
  });
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
    await rm(folder, { recursive: true, force: true });
  });
  const fixture = async (label: string) => {
    const t = await makeClearFixture(label);
    created.push(t.ws.id);
    return t;
  };
  const save = async (bytes: Buffer) => {
    const path = join(folder, ++files + ".dump");
    await writeFile(path, bytes);
    return path;
  };
  const copy = async (options: Partial<DumpOptions> = {}) => save(await makeDump({ database: DATABASE, ...options }));
  const run = async (t: Fixture, ...more: string[]) => {
    const lines: string[] = [];
    await runClearCommand(["--workspace", t.ws.id, "--user", t.ownerId, ...more], DATABASE, (text) => lines.push(text));
    return lines.join("\n");
  };
  const refusal = (t: Fixture, ...more: string[]) => run(t, ...more).then(() => "ran", (err: Error) => err.message);
  const expected = (text: string) => /Templates that go: (\d+)/.exec(text)![1] + "," + /Sections that go: (\d+)/.exec(text)![1];

  it("does a dry run by default: ids and counts, no names, nothing changed; then clears, writes the same audit record, and brings all of it back", async () => {
    const t = await fixture("clear-script");
    const [before, audit] = [await t.rows(), await db.auditLog.count({ where: { workspaceId: t.ws.id } })];
    const dry = await run(t);
    expect(dry).toContain("Dry run: nothing was changed.");
    expect(dry).toContain(t.plain.id);
    expect(dry).not.toMatch(/ZZ|Plain|Cover/);
    expect([await t.rows(), await db.auditLog.count({ where: { workspaceId: t.ws.id } })]).toEqual([before, audit]);

    const done = await run(t, "--apply", "--expect", expected(dry), "--copy", await copy());
    expect(done).not.toMatch(/ZZ/);
    const group = /Group: (\S+)/.exec(done)![1]!;
    const after = await t.rows();
    expect(after.templates.filter((one) => one.deletedAt === null).map((one) => one.id).sort()).toEqual([...t.locked.templateIds, t.byName.id].sort());
    expect(await db.auditLog.findFirst({ where: { workspaceId: t.ws.id, resource: "bin", resourceId: group } })).toMatchObject({ action: "TEMPLATES_CLEARED", actorId: t.ownerId });

    // The copy from before the clearing is no copy of what an undo would change.
    expect(await refusal(t, "--undo", group)).toContain("needs --copy");
    await run(t, "--undo", group, "--copy", await copy());
    expect(await t.rows()).toEqual(before);
    expect(await refusal(t, "--undo", group, "--copy", await copy())).toBe("Nothing of this group is in the recycle bin any more.");
  });

  it("keeps what --keep names with the sections it prints, and lets go a letter kept for its name only with --release", async () => {
    const t = await fixture("clear-script-keep");
    const part = (text: string, title: string) => text.split(title + ": ")[1]!.split("\n").slice(1).join("\n").split(/^\S/m)[0]!.split("\n").map((line) => line.trim()).filter((line) => line !== "");
    // A Word template whose file is not there, from before its tags were kept: what it holds cannot be told.
    const unread = await t.template("ZZ UX TEST Corporate services", { oakDoc: { storageKey: "zz/none.docx", sha256: "a".repeat(64), fileName: "ZZ.docx", fileSize: 1, fieldTags: ["company.name"], schemaVersion: 1 } } as never);
    const dry = await run(t);
    expect(dry.startsWith("Database: " + DATABASE + "\n")).toBe(true);
    expect(part(dry, "lets them go: named like an engagement letter")).toEqual([t.byName.id]);
    expect(part(dry, "lets them go: its Word file can't be read, so it may hold a service agreement")).toEqual([unread.id]);
    expect(part((await run(t, "--release", unread.id)).split("Templates that stay")[0]!, "Templates that go")).toContain(unread.id);
    const kept = (await run(t, "--keep", t.plain.id, "--release", t.byName.id)).split("Templates that stay")[0]!;
    expect(part(kept, "Templates that go")).toContain(t.byName.id);
    expect(kept).not.toContain(t.plain.id);
    expect(kept).not.toContain(t.foot.id);
    expect(kept).not.toContain(t.inner.id);
    expect(await refusal(t, "--keep", "zz-nobody")).toBe("Not a template or section of this workspace: zz-nobody");
  });

  it("refuses without a copy made just before: none, old, another file, another database, cut short, without the tables, or from before a change", async () => {
    const t = await fixture("clear-script-copy");
    const before = await t.rows();
    const apply = ["--apply", "--expect", expected(await run(t))];
    expect(await refusal(t, ...apply)).toContain("--apply needs --copy");
    const old = await copy();
    await utimes(old, new Date(), new Date(Date.now() - 31 * 60_000));
    expect(await refusal(t, ...apply, "--copy", old)).toContain("not from the last 30 minutes");
    expect(await refusal(t, ...apply, "--copy", await save(Buffer.from("ZZ not a copy at all")))).toContain("not a copy made with pg_dump");
    expect(await refusal(t, ...apply, "--copy", await copy({ database: "zz_other" }))).toBe("The copy is of another database.");
    const whole = await makeDump({ database: DATABASE });
    for (const cut of [whole.length - 1, whole.length - 5, Math.floor(whole.length / 2), 60]) expect(await refusal(t, ...apply, "--copy", await save(whole.subarray(0, cut)))).toMatch(/not whole|damaged/);
    expect(await refusal(t, ...apply, "--copy", await copy({ without: ["TemplatePartial"] }))).toContain("it lacks the data of TemplatePartial.");
    // As pg_dump -t of the two tables gives, and as one that leaves the data of another out.
    expect(await refusal(t, ...apply, "--copy", await copy({ only: ["DocumentTemplate", "TemplatePartial"] }))).toMatch(/^The copy is not of the whole database: it lacks the data of \w+, \w+, \w+ and \d+ more\. Make one without choosing tables\.$/);
    expect(await refusal(t, "--copy", await copy({ without: ["Company"] }))).toContain("it lacks the data of Company.");
    const stale = await copy();
    await db.templatePartial.update({ where: { id: t.scope.id }, data: { displayName: "ZZ changed since" } });
    expect(await refusal(t, ...apply, "--copy", stale)).toContain("have changed since the copy was made");
    expect((await t.rows()).templates).toEqual(before.templates);
  });

  it("reads what pg_dump of PostgreSQL 12 to 18 writes, packed or not", async () => {
    const t = await fixture("clear-script-versions");
    for (const options of [{ minor: 14 }, { minor: 14, packed: false }, { minor: 15 }, { minor: 16, packed: false }] as const) expect(await run(t, "--copy", await copy(options))).toContain("The copy holds every template and section as it is now.");
  });

  it("refuses other numbers than the dry run gave, somebody who is not an owner, and arguments it does not know", async () => {
    const t = await fixture("clear-script-refuse");
    const path = await copy();
    expect(await refusal(t, "--apply", "--expect", "1,1", "--copy", path)).toContain("--expect says 1 templates and 1 sections");
    expect(await refusal(t, "--apply", "--copy", path)).toContain("--apply needs --expect");
    expect(await refusal(t, "--everything")).toContain('Unknown argument "--everything"');
    expect(await refusal(t, "--apply", "--undo", "zz", "--copy", path)).toContain("one step at a time");
    await expect(runClearCommand(["--workspace", t.ws.id, "--user", t.maker.userId!], DATABASE, () => undefined)).rejects.toThrow();
  });

  it("names an automation that is on by its id only, and refuses while it is", async () => {
    const t = await fixture("clear-script-on");
    const row = await makeAutomation({ workspaceId: t.ws.id, ownerId: t.ownerId, trigger: "COMPANY_CREATED" });
    await db.automationStep.create({ data: { workspaceId: t.ws.id, automationId: row.id, position: 0, actionType: "PREPARE_DOCUMENT", config: { templateIds: [t.letter.id], values: {} } } });
    const dry = await run(t);
    expect(dry).toContain("Automations that are on and stop this: 1\n  " + row.id);
    expect(dry).toContain("would be refused");
    const refused = await refusal(t, "--apply", "--expect", expected(dry), "--copy", await copy());
    expect(refused).toContain("the automations above are on");
    expect(refused).not.toContain(row.name);
  });
});
