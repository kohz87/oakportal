import type { ReactElement, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// There is no DOM renderer here: each editor is called as a plain function, and its element tree is searched.
const hooks = vi.hoisted(() => ({ slots: [] as unknown[], at: 0, state: null as unknown, typed: false, action: null as unknown, reply: null as unknown }));
// What each save action answers: the test decides when, by settling hooks.reply.
const answer = vi.hoisted(() => () => new Promise((resolve) => void (hooks.reply = resolve)));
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
vi.mock("@/app/(staff)/setup/templates/[id]/actions/save-template-action", () => ({ saveTemplateAction: answer }));
vi.mock("@/app/(staff)/setup/partials/[id]/actions/save-partial-action", () => ({ savePartialAction: answer }));
vi.mock("@/app/(staff)/setup/rules/actions/update-draft-action", () => ({ updateDraftAction: answer }));

import { AutomationBuilder } from "../automations/_components/AutomationBuilder";
import { VaultUploadPanel } from "../documents/vault/upload/_components/VaultUploadPanel";
import { PartialEditor } from "../setup/partials/[id]/_components/PartialEditor";
import { DraftEditor } from "../setup/rules/_components/DraftEditor";
import { TemplateEditor } from "../setup/templates/[id]/_components/TemplateEditor";

type Node = ReactElement<Record<string, unknown>>;

beforeEach(() => Object.assign(hooks, { slots: [], at: 0, state: {}, typed: false }));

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

  const template = () => TemplateEditor({ template: { id: "t1", name: "ZZ UX TEST", description: null, category: "LETTER", pageSize: "A4", contentJson: null }, partials: [], specs: [], workspaceMargins: { top: 25, right: 20, bottom: 25, left: 20 }, isNew: false, userId: null });

  it("the template editor, until a save works", async () => {
    expect(dirty(draw(template))).toBe(false);
    hooks.typed = true;
    expect(dirty(draw(template))).toBe(true);
    hooks.typed = false;
    call(draw(template), "RichEditor", "onChange", doc("ZZ UX TEST"));
    expect(dirty(draw(template))).toBe(true);
    await save(draw(template));
    expect(dirty(draw(template))).toBe(false);
  });

  it("the template editor, for text typed while a save is running", async () => {
    call(draw(template), "RichEditor", "onChange", doc("ZZ UX TEST"));
    await save(draw(template), () => call(draw(template), "RichEditor", "onChange", doc("ZZ UX TEST more")));
    expect(dirty(draw(template))).toBe(true);
  });

  const partial = { id: "p1", name: "zz", displayName: "ZZ UX TEST", description: null, category: "AGREEMENT", contentJson: doc("ZZ UX TEST published") };
  let hasDraft = false;
  let published: object = partial;
  const partialEditor = () => PartialEditor({ partial: published as typeof partial, partials: [], hasDraft, version: 1, draftSavedAt: null });
  const type = (text: string) => call(draw(partialEditor), "RichEditor", "onChange", doc(text));
  const wording = (tree: ReactNode) => find(tree, "RichEditor")!;
  const sentField = (tree: ReactNode): string => {
    if (Array.isArray(tree)) return tree.map(sentField).join("");
    if (!tree || typeof tree !== "object" || !("props" in tree) || !tree.props) return "";
    const props = (tree as Node).props;
    return props.name === "contentJson" ? String(props.value) : sentField(props.children as ReactNode);
  };

  it("the partial editor, until a save works", async () => {
    hasDraft = false;
    published = partial;
    expect(dirty(draw(partialEditor))).toBe(false);
    type("ZZ UX TEST changed");
    expect(dirty(draw(partialEditor))).toBe(true);
    await save(draw(partialEditor));
    expect(dirty(draw(partialEditor))).toBe(false);
    call(draw(partialEditor), "PartialDetailsMenu", "onChange", { name: "zz2", displayName: "", category: "AGREEMENT", description: "" });
    expect(dirty(draw(partialEditor))).toBe(true);
  });

  it("the partial editor, for text typed while a draft save is running", async () => {
    hasDraft = false;
    published = partial;
    type("ZZ UX TEST draft");
    await save(draw(partialEditor), () => type("ZZ UX TEST draft more"), { ...saved(), saved: "draft" });
    hasDraft = true;
    expect(dirty(draw(partialEditor))).toBe(true);
    expect(sentField(draw(partialEditor))).toContain("draft more");
  });

  it("the partial editor keeps text typed while its draft was being published", async () => {
    hasDraft = true;
    published = partial;
    type("ZZ UX TEST final");
    const key = wording(draw(partialEditor)).key;
    await save(draw(partialEditor), () => type("ZZ UX TEST final more"), afterPublish());
    hasDraft = false;
    published = { ...partial, contentJson: doc("ZZ UX TEST final") };
    expect(sentField(draw(partialEditor))).toContain("final more");
    expect(wording(draw(partialEditor)).key).toBe(key);
    expect(dirty(draw(partialEditor))).toBe(true);
  });

  it("the partial editor shows the published text again after a publish with nothing typed since, or a discard", async () => {
    hasDraft = true;
    published = partial;
    type("ZZ UX TEST final");
    await save(draw(partialEditor), undefined, afterPublish());
    hasDraft = false;
    published = { ...partial, contentJson: doc("ZZ UX TEST cleaned by the server") };
    expect(sentField(draw(partialEditor))).toContain("cleaned by the server");
    expect(dirty(draw(partialEditor))).toBe(false);
    // A later draft, kept and then discarded, resets too.
    hasDraft = true;
    draw(partialEditor);
    type("ZZ UX TEST to be discarded");
    hasDraft = false;
    expect(sentField(draw(partialEditor))).toContain("cleaned by the server");
    expect(dirty(draw(partialEditor))).toBe(false);
  });

  it("the partial editor still resets on a discard after a publish that did not take effect", async () => {
    hasDraft = true;
    published = partial;
    type("ZZ UX TEST asked to publish");
    await save(draw(partialEditor));
    type("ZZ UX TEST typed after");
    hasDraft = false;
    expect(sentField(draw(partialEditor))).toContain("ZZ UX TEST published");
    expect(dirty(draw(partialEditor))).toBe(false);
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
