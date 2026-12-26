import { beforeEach, describe, expect, it, vi } from "vitest";
import { restoreTemplateVersionAction } from "../history/actions/restore-template-version-action";
import { replaceWordFileAction } from "./replace-word-file-action";
import { saveFieldTypesAction } from "./save-field-types-action";
import { saveTemplateAction } from "./save-template-action";

const mocks = vi.hoisted(() => ({ update: vi.fn(), types: vi.fn(), word: vi.fn(), restore: vi.fn(), redirect: vi.fn(), losing: vi.fn(async (): Promise<string[]> => []) }));
vi.mock("@/server/templates/automations-losing-resolutions", () => ({ automationsLosingResolutions: mocks.losing }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect, unstable_rethrow: () => undefined }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person" }) }));
vi.mock("@/lib/ui/set-flash-message", () => ({ setFlashMessage: vi.fn() }));
vi.mock("@/server/templates/update-template", () => ({ updateTemplate: mocks.update }));
vi.mock("@/server/templates/save-template-field-types", () => ({ saveTemplateFieldTypes: mocks.types }));
vi.mock("@/server/templates/replace-word-template-file", () => ({ replaceWordTemplateFile: mocks.word }));
vi.mock("@/server/templates/versions/restore-template-version", () => ({ restoreTemplateVersion: mocks.restore }));

// Regression: a template save sent nothing about the version it was made from, so it silently overwrote a colleague's.
describe("every save on a template's page carries the version the page showed", () => {
  const form = (fields: Record<string, string>) => {
    const data = new FormData();
    for (const [key, value] of Object.entries({ id: "t1", templateId: "t1", name: "ZZ", category: "OTHER", pageSize: "A4", ...fields })) data.set(key, value);
    data.set("file", new File(["zz"], "zz.docx"));
    return data;
  };
  const publish = (seenVersion: number) => saveTemplateAction({ id: "t1", name: "ZZ", description: "", category: "OTHER", pageSize: "A4", contentJson: "", seenVersion });
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.update.mockResolvedValue({ kind: "done", value: { version: 5 } });
    mocks.types.mockResolvedValue({ version: 5 });
    mocks.word.mockResolvedValue({ version: 5, fieldCount: 0, unsupported: [] });
  });

  it("passes it on, and returns the next one", async () => {
    expect((await publish(4)).seen?.version).toBe(5);
    // The page shows everything that prints as sections, so what it publishes takes the place of an old list of resolutions.
    expect(mocks.update.mock.calls[0]?.slice(3)).toEqual([4, { allSections: true }]);
    expect(await replaceWordFileAction(null, form({ seenVersion: "4" }))).toMatchObject({ ok: true, version: 5 });
    expect(mocks.word.mock.calls[0]?.[1]).toMatchObject({ seenVersion: 4 });
    expect(await saveFieldTypesAction({ templateId: "t1", seenVersion: 4, fields: [] })).toEqual({ ok: true, version: 5 });
    await restoreTemplateVersionAction({}, form({ version: "2", seenVersion: "4" }));
    expect(mocks.restore.mock.calls[0]?.[1]).toEqual({ templateId: "t1", version: 2, seenVersion: 4 });
    expect(mocks.redirect).toHaveBeenCalledWith("/setup/templates/t1/history");
  });

  it("publishes nothing while automations would stop by it, until somebody says so", async () => {
    mocks.losing.mockResolvedValue(["ZZ New company papers"]);
    const text = { id: "t1", name: "ZZ", description: "", category: "OTHER", pageSize: "A4", contentJson: JSON.stringify({ type: "doc", content: [] }), seenVersion: 4 };
    expect(await saveTemplateAction(text)).toMatchObject({ ok: false, losing: ["ZZ New company papers"] });
    expect(mocks.update).not.toHaveBeenCalled();
    expect((await saveTemplateAction({ ...text, sure: true })).seen?.version).toBe(5);
    mocks.losing.mockResolvedValue([]);
  });

  it.each(["", "x", "0", "-1"])("refuses a save with the version %j before it reaches the service", async (seenVersion) => {
    const said = "This page is out of date. Reload it and try again.";
    expect((await publish(Number(seenVersion || NaN))).error).toBe(said);
    expect(await replaceWordFileAction(null, form({ seenVersion }))).toMatchObject({ ok: false, error: said });
    expect(await saveFieldTypesAction({ templateId: "t1", seenVersion: Number(seenVersion) > 0 ? 1 : 0, fields: [] })).toMatchObject({ ok: false, error: said });
    expect(await restoreTemplateVersionAction({}, form({ version: "2", seenVersion }))).toEqual({ error: said });
    for (const service of [mocks.update, mocks.word, mocks.types, mocks.restore, mocks.redirect]) expect(service).not.toHaveBeenCalled();
  });
});
