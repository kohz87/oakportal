import type { ReactElement, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// There is no DOM renderer here: each editor is called as a plain function, and its element tree is searched.
const hooks = vi.hoisted(() => ({ slots: [] as unknown[], at: 0, state: null as unknown, typed: false, pending: false, running: null as unknown, action: null as unknown, reply: null as unknown }));
// What each save action answers: the test decides when, by settling hooks.reply.
const answer = vi.hoisted(() => () => new Promise((resolve) => void (hooks.reply = resolve)));
const templateSave = vi.hoisted(() => vi.fn<(input: unknown) => Promise<unknown>>(answer));
const sectionSave = vi.hoisted(() => vi.fn<(input: unknown) => Promise<unknown>>(answer));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (initial: unknown) => {
    const at = hooks.at++;
    if (!(at in hooks.slots)) hooks.slots[at] = typeof initial === "function" ? (initial as () => unknown)() : initial;
    return [hooks.slots[at], (next: unknown) => void (hooks.slots[at] = typeof next === "function" ? (next as (v: unknown) => unknown)(hooks.slots[at]) : next)];
  },
  useActionState: (action: unknown) => {
    hooks.action = action;
    return [hooks.state, () => undefined, false];
  },
  useTransition: () => [hooks.pending, (run: () => Promise<void>) => void (hooks.running = run())],
  useMemo: (make: () => unknown) => make(),
  useRef: (value: unknown) => ({ current: value }),
  useEffect: () => undefined,
  // No provider is drawn here, so a context has its default.
  useContext: (context: { _currentValue: unknown }) => context._currentValue,
}));
vi.mock("@/components/ui", async (original) => ({
  ...(await original<typeof import("@/components/ui")>()),
  UnsavedChangesGuard: function UnsavedChangesGuard() {
    return null;
  },
  useDirtyForm: () => hooks.typed,
  useToast: () => ({ toast: vi.fn() }),
}));
vi.mock("@/app/(staff)/_shared/use-kept-form", () => ({
  useKeptForm: (action: unknown) => {
    hooks.action = action;
    return { state: hooks.state, formProps: { ref: { current: null } } };
  },
}));
vi.mock("@/components/editor/RichEditor", () => ({
  RichEditor: function RichEditor() {
    return null;
  },
}));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/app/(staff)/automations/actions/save-automation-action", () => ({ saveAutomationAction: vi.fn() }));
vi.mock("@/app/(staff)/automations/actions/test-on-event-action", () => ({ testOnRecentEventAction: vi.fn() }));
vi.mock("@/app/(staff)/documents/vault/upload/_lib/run-upload-queue", () => ({ runUploadQueue: () => new Promise(() => undefined) }));
vi.mock("@/app/(staff)/documents/vault/actions/upload-vault-file-action", () => ({ uploadVaultFileAction: vi.fn() }));
vi.mock("@/app/(staff)/setup/templates/[id]/actions/save-template-action", () => ({ saveTemplateAction: templateSave }));
vi.mock("@/components/editor/LibraryEditor", () => ({
  LibraryEditor: function LibraryEditor() {
    return null;
  },
}));
vi.mock("@/app/(staff)/setup/sections/[id]/actions/save-section-action", () => ({ saveSectionAction: sectionSave }));
vi.mock("@/app/(staff)/setup/sections/[id]/actions/discard-section-draft-action", () => ({ discardSectionDraftAction: vi.fn() }));
vi.mock("@/app/(staff)/setup/rules/actions/update-draft-action", () => ({ updateDraftAction: answer }));

import { AutomationBuilder } from "../automations/_components/AutomationBuilder";
import { VaultUploadPanel } from "../documents/vault/upload/_components/VaultUploadPanel";
import { DraftEditor } from "../setup/rules/_components/DraftEditor";
import { SectionEditor, type SectionEditorProps } from "../setup/sections/[id]/_components/SectionEditor";
import { TemplateEditor } from "../setup/templates/[id]/_components/TemplateEditor";

type Node = ReactElement<Record<string, unknown>>;

beforeEach(() => Object.assign(hooks, { slots: [], at: 0, state: {}, typed: false, pending: false }));
beforeEach(() => void sectionSave.mockClear());

// The helpers live inside one describe so that the file declares no top-level functions (check:one-function).
describe("an editor with unsaved work warns before Back drops it", () => {
  const find = (node: ReactNode, name: string): Node | null => {
    if (Array.isArray(node)) return node.reduce<Node | null>((found, child) => found ?? find(child, name), null);
    if (!node || typeof node !== "object" || !("props" in node) || !node.props) return null;
    const element = node as Node;
    if (typeof element.type === "function" && element.type.name === name) return element;
    return Object.values(element.props).reduce<Node | null>((found, value) => found ?? find(value as ReactNode, name), null);
  };
  // A setState during render only shows on the next run, so each look renders twice.
  const draw = (render: () => ReactNode) => {
    hooks.at = 0;
    render();
    hooks.at = 0;
    return render();
  };
  const dirty = (tree: ReactNode) => find(tree, "UnsavedChangesGuard")?.props.dirty;
  const call = (tree: ReactNode, name: string, prop: string, value: unknown) => (find(tree, name)!.props[prop] as (v: unknown) => void)(value);
  const saved = () => ({ ok: true, savedAt: "22 Dec 2026, 10:00" });

  it("the automation builder, only for a person who can edit", () => {
    const props = { automationId: "a1", saved: { name: "ZZ UX TEST", description: null, trigger: "FORM_SUBMITTED" as const, formId: "f1", conditions: {}, steps: [] }, savedFormTitle: "ZZ UX TEST form", status: "DRAFT", forms: [], questions: [], idQuestions: [], problems: [], responses: [], canSeeResponses: true, canEdit: true, canApprove: false, canArchive: false };
    const render = () => AutomationBuilder(props);
    expect(dirty(draw(render))).toBe(false);
    call(draw(render), "TriggerCard", "onChange", { formId: "f2" });
    expect(dirty(draw(render))).toBe(true);
    expect(dirty(draw(() => AutomationBuilder({ ...props, canEdit: false })))).toBe(false);
  });

  it("the vault upload, while files are being sent", () => {
    const render = () => VaultUploadPanel({ companies: [], categories: [], models: { models: [] } as never, initialCompanyId: "c1" });
    expect(dirty(draw(render))).toBe(false);
    call(draw(render), "VaultDropZone", "onFiles", [new File(["x"], "ZZ UX TEST.pdf")]);
    expect(dirty(draw(render))).toBe(true);
  });

  // Sends what is on screen as the form would, lets the person do more, then lets the save answer.
  const save = async (tree: ReactNode, meanwhile: () => void = () => undefined, result: object = saved()) => {
    const data = new FormData();
    const hidden = (node: ReactNode) => {
      if (Array.isArray(node)) return node.forEach(hidden);
      if (!node || typeof node !== "object" || !("props" in node) || !node.props) return;
      const props = (node as Node).props;
      if (props.type === "hidden") data.set(String(props.name), String(props.value ?? props.defaultValue ?? ""));
      Object.values(props).forEach((value) => hidden(value as ReactNode));
    };
    hidden(tree);
    const done = (hooks.action as (previous: unknown, formData: FormData) => Promise<unknown>)(hooks.state, data);
    meanwhile();
    (hooks.reply as (value: object) => void)(result);
    await done;
    hooks.state = result;
  };
  // A publish that took effect says which version the next save carries.
  const afterPublish = () => ({ ...saved(), seen: { version: 2, draftSavedAt: null } });
  const doc = (text: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });

  const button = (node: ReactNode, words: string): Node | null => {
    if (Array.isArray(node)) return node.reduce<Node | null>((found, child) => found ?? button(child, words), null);
    if (!node || typeof node !== "object" || !("props" in node) || !node.props) return null;
    return (node as Node).props.children === words ? (node as Node) : button((node as Node).props.children as ReactNode, words);
  };
  let turned = false;
  const template = () => TemplateEditor({ template: { id: "t1", name: "ZZ UX TEST", description: null, category: "LETTER", pageSize: "A4", isActive: true }, doc: doc("ZZ UX TEST published"), turned, library: [], words: {}, specs: [], workspaceMargins: { top: 25, right: 20, bottom: 25, left: 20 }, can: { update: true, duplicate: true, delete: true, share: true }, actions: null, fieldTypes: null });
  const publish = async (result: object, meanwhile: () => void = () => undefined) => {
    const before = templateSave.mock.calls.length;
    (button(draw(template), "Publish")!.props.onClick as () => void)();
    // The library is read again first, and then the save is sent.
    await vi.waitFor(() => expect(templateSave.mock.calls.length).toBe(before + 1));
    meanwhile();
    (hooks.reply as (value: object) => void)(result);
    await hooks.running;
  };
  const sentText = () => (templateSave.mock.lastCall![0] as { contentJson: string }).contentJson;

  it("the page of a template, until a publish works", async () => {
    expect(dirty(draw(template))).toBe(false);
    expect(button(draw(template), "Publish")!.props.disabled).toBe(true);
    call(draw(template), "RichEditor", "onChange", doc("ZZ UX TEST"));
    expect(dirty(draw(template))).toBe(true);
    await publish({ ok: false, error: "ZZ UX TEST refused" });
    expect(dirty(draw(template))).toBe(true);
    await publish(afterPublish());
    expect(dirty(draw(template))).toBe(false);
    expect(button(draw(template), "Publish")!.props.disabled).toBe(true);
  });

  it("the page of a template, for text typed while a publish is running", async () => {
    call(draw(template), "RichEditor", "onChange", doc("ZZ UX TEST"));
    await publish(afterPublish(), () => call(draw(template), "RichEditor", "onChange", doc("ZZ UX TEST more")));
    expect(dirty(draw(template))).toBe(true);
  });

  it("the page of a template that is not stored as sections yet can publish them at once, and leaving it loses nothing", async () => {
    turned = true;
    expect(dirty(draw(template))).toBe(false);
    expect(button(draw(template), "Publish")!.props.disabled).toBe(false);
    await publish(afterPublish());
    expect(sentText()).toBe(JSON.stringify(doc("ZZ UX TEST published")));
    expect(button(draw(template), "Publish")!.props.disabled).toBe(true);
    turned = false;
  });

  const settings = { use: "on" as const, numbered: false, numberStop: false, pageBreakBefore: false, repeat: null, posts: null };
  const published = { name: "zz", label: "ZZ UX TEST", category: "OTHER", description: "", header: null, settings, contentJson: JSON.stringify(doc("ZZ UX TEST published")) } as unknown as SectionEditorProps["loaded"];
  let page = { loaded: published, hasDraft: false, version: 1, draftSavedAt: null as string | null };
  const NOBODY = { count: 0, templates: [], serviceCount: 0, services: [] };
  let users: SectionEditorProps["users"] = NOBODY;
  const section = () => SectionEditor({ id: "p1", title: "ZZ UX TEST", ...page, users, oldText: null, word: null, sections: [], canUpdate: true, canDelete: false, preview: null });
  const type = (text: string) => call(draw(section), "LibraryEditor", "onChange", doc(text));
  const press = (words: string) => (button(draw(section), words)!.props.onClick as () => void)();
  const settle = async (result: object) => {
    (hooks.reply as (value: object) => void)(result);
    await hooks.running;
  };
  const setUp = (changes: object) => call((find(draw(section), "LibraryEditor")!.props.side as (editor: null) => ReactNode)(null), "SectionSettingsCard", "onChange", changes);
  const words = () => String(find(draw(section), "LibraryEditor")!.props.initial);
  const sent = () => sectionSave.mock.lastCall![0] as { intent: string; seen: object; values: { contentJson: string } };
  const openSection = (changes: Partial<typeof page> = {}) => {
    page = { loaded: published, hasDraft: false, version: 1, draftSavedAt: null, ...changes };
    users = NOBODY;
  };
  const DRAFT = { hasDraft: true, draftSavedAt: "2026-12-26T01:00:00.000Z" };

  it("the page of a section, until a save works", async () => {
    openSection();
    expect(dirty(draw(section))).toBe(false);
    expect(button(draw(section), "Publish")!.props.disabled).toBe(true);
    type("ZZ UX TEST changed");
    expect(dirty(draw(section))).toBe(true);
    press("Save draft");
    await settle({ ok: false, error: "ZZ UX TEST refused" });
    expect(dirty(draw(section))).toBe(true);
    press("Save draft");
    await settle({ ...saved(), saved: "draft", seen: { version: 1, draftSavedAt: DRAFT.draftSavedAt } });
    expect(dirty(draw(section))).toBe(false);
    // The next save carries what the last one answered, not what the page loaded with.
    setUp({ label: "ZZ UX TEST renamed" });
    expect(dirty(draw(section))).toBe(true);
    press("Save draft");
    expect(sent().seen).toEqual({ version: 1, draftSavedAt: DRAFT.draftSavedAt });
  });

  it("the page of a section, for text typed while a save is running", async () => {
    openSection();
    type("ZZ UX TEST draft");
    press("Save draft");
    type("ZZ UX TEST draft more");
    await settle({ ...saved(), saved: "draft", seen: { version: 1, draftSavedAt: DRAFT.draftSavedAt } });
    openSection(DRAFT);
    expect(dirty(draw(section))).toBe(true);
    expect(words()).toContain("draft more");
  });

  it("the page of a section sends nothing while a save is running", () => {
    openSection();
    type("ZZ UX TEST draft");
    hooks.pending = true;
    press("Save draft");
    expect(sectionSave).not.toHaveBeenCalled();
  });

  it("the page of a section keeps text typed while its draft was being published", async () => {
    openSection(DRAFT);
    type("ZZ UX TEST final");
    const key = find(draw(section), "LibraryEditor")!.key;
    press("Publish");
    expect(sent().intent).toBe("publish");
    type("ZZ UX TEST final more");
    await settle(afterPublish());
    openSection({ version: 2 });
    expect(words()).toContain("final more");
    expect(find(draw(section), "LibraryEditor")!.key).toBe(key);
    expect(dirty(draw(section))).toBe(true);
  });

  it("the page of a section shows the published words again after a discard, also after a publish that was refused", async () => {
    openSection(DRAFT);
    type("ZZ UX TEST asked to publish");
    press("Publish");
    await settle({ ok: false, error: "ZZ UX TEST refused" });
    type("ZZ UX TEST typed after");
    openSection();
    expect(words()).toContain("ZZ UX TEST published");
    expect(dirty(draw(section))).toBe(false);
  });

  it("Publish on a section that templates use asks first, and one without a name is not sent", () => {
    openSection(DRAFT);
    users = { count: 1, templates: [{ id: "t1", name: "ZZ UX TEST template" }], services: [] } as unknown as SectionEditorProps["users"];
    press("Publish");
    expect(sectionSave).not.toHaveBeenCalled();
    const dialog = find(draw(section), "PublishDialog")!;
    expect(dialog.props.open).toBe(true);
    (dialog.props.onConfirm as () => void)();
    expect(sent().intent).toBe("publish");
    sectionSave.mockClear();
    setUp({ label: " " });
    press("Publish");
    expect(find(draw(section), "PublishDialog")!.props.open).toBe(false);
    expect(sectionSave).not.toHaveBeenCalled();
  });

  let revision = 1;
  const rule = () => DraftEditor({ ruleId: "r1", code: "ZZ", name: "ZZ UX TEST", description: "", draftRevision: revision, recurrence: null, applicability: null, parameters: [], milestones: [] });
  const rename = (name: string) => call(draw(rule), "TextInput", "onChange", { target: { value: name } });

  it("the deadline rule draft, until a save works", async () => {
    revision = 1;
    hooks.state = null;
    expect(dirty(draw(rule))).toBe(false);
    rename("ZZ UX TEST renamed");
    expect(dirty(draw(rule))).toBe(true);
    // Someone else's save refreshing the page does not make this typing saved.
    revision = 2;
    expect(dirty(draw(rule))).toBe(true);
    await save(draw(rule));
    revision = 3;
    expect(dirty(draw(rule))).toBe(false);
  });

  it("the deadline rule draft, for typing while a save is running", async () => {
    revision = 1;
    hooks.state = null;
    rename("ZZ UX TEST renamed");
    await save(draw(rule), () => rename("ZZ UX TEST renamed again"));
    revision = 2;
    expect(dirty(draw(rule))).toBe(true);
  });
});
