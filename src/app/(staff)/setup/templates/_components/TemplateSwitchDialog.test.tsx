import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "@/components/ui";
import type { ConfirmDialogProps } from "@/components/ui/ConfirmDialog";
import type { TemplateSwitchPlan } from "@/lib/templates/switch/template-switch-types";
import { findElements } from "../../../../../../tests/helpers/find-elements";
import { loadTemplateSwitchAction } from "../actions/load-template-switch-action";
import { switchTemplateAction } from "../actions/switch-template-action";
import { TemplateSwitchDialog } from "./TemplateSwitchDialog";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
const seen = vi.hoisted(() => ({ toast: vi.fn(), refresh: vi.fn(), version: 1, adopted: [] as (number | undefined)[], done: Promise.resolve() as Promise<unknown> }));
vi.mock("react", async (original) => {
  const react = await original<typeof import("react")>();
  return {
    ...(await import("../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(react, slots),
    useCallback: (run: unknown) => run,
    useContext: () => ({
      version: seen.version,
      save: async (send: (version: number) => Promise<unknown>, versionOf: (result: unknown) => number | undefined) => {
        const result = await send(seen.version);
        seen.adopted.push(versionOf(result));
        return result;
      },
    }),
    useTransition: () => [false, (run: () => Promise<unknown>) => void (seen.done = run())],
  };
});
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: seen.refresh }) }));
vi.mock("@/components/ui", async (original) => ({ ...(await original<object>()), useToast: () => ({ toast: seen.toast }) }));
vi.mock("../actions/load-template-switch-action", () => ({ loadTemplateSwitchAction: vi.fn() }));
vi.mock("../actions/switch-template-action", () => ({ switchTemplateAction: vi.fn() }));

const PLAN: TemplateSwitchPlan = {
  kind: "use",
  name: "ZZ Letter (Oakportal)",
  otherName: "ZZ Letter",
  presets: ["ZZ AGM pack"],
  automations: [{ id: "a1", name: "ZZ New client", on: true, problems: [] }, { id: "a2", name: null, on: false, problems: ["Map these placeholders."] }],
  runs: 1,
  report: {
    notes: [{ part: "missing", code: "condition-list", what: "This text printed only when the director is a company. It always prints now.", place: "Signatures" }],
    words: { ran: true, problem: null, cases: 2, untested: 0, same: false, differences: [] },
  },
  stops: [],
  stamp: "s1",
};

describe("TemplateSwitchDialog", () => {
  const onClose = vi.fn();
  const draw = () => {
    slots.next = 0;
    return findElements(TemplateSwitchDialog({ templateId: "t1", onClose }), (element) => element.type === ConfirmDialog)[0]!.props as ConfirmDialogProps;
  };
  const open = async (plan: Partial<TemplateSwitchPlan> = {}) => {
    vi.mocked(loadTemplateSwitchAction).mockResolvedValue({ plan: { ...PLAN, ...plan } });
    draw();
    await new Promise((done) => setTimeout(done));
    return draw();
  };
  const text = (props: ConfirmDialogProps) => renderToStaticMarkup(<>{props.children}</>).replace(/<[^>]+>/g, " ");
  const confirm = async (props: ConfirmDialogProps) => {
    props.onConfirm();
    await seen.done;
  };

  beforeEach(() => {
    slots.values.length = 0;
    seen.version = 1;
    seen.adopted = [];
    vi.clearAllMocks();
    vi.mocked(loadTemplateSwitchAction).mockReturnValue(new Promise(() => undefined));
  });

  it("shows what moves and every reported point of the conversion before it can be confirmed", async () => {
    expect(draw().confirmHidden).toBe(true);
    const props = await open();
    expect(props).toMatchObject({ title: "Use “ZZ Letter (Oakportal)”?", confirmLabel: "Use this one", confirmHidden: false });
    for (const part of ["ZZ AGM pack", "ZZ New client", "An automation you can&#x27;t open", "Map these placeholders.", "1 automation run under way", "It always prints now.", "Signatures", "The words differ"]) expect(text(props)).toContain(part);
  });

  it("has no confirm button while something stops it", async () => {
    const props = await open({ stops: ["Pause it first."] });
    expect(props).toMatchObject({ confirmHidden: true, cancelLabel: "Close" });
    expect(text(props)).toContain("Pause it first.");
  });

  it("confirms what was shown, and gives the page the new version only when nobody saved in between", async () => {
    vi.mocked(switchTemplateAction).mockResolvedValue({ ok: true, version: 2 });
    await confirm(await open());
    expect(switchTemplateAction).toHaveBeenCalledWith("t1", "s1");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(seen.refresh).toHaveBeenCalledTimes(1);
    vi.mocked(switchTemplateAction).mockResolvedValue({ ok: true, version: 9 });
    await confirm(draw());
    vi.mocked(switchTemplateAction).mockResolvedValue({ ok: true, version: null });
    await confirm(draw());
    expect(seen.adopted).toEqual([2, undefined, undefined]);
  });

  it("says why it was refused and shows the plan as it is now", async () => {
    vi.mocked(switchTemplateAction).mockResolvedValue({ ok: false, error: "Something here changed." });
    const props = await open();
    vi.mocked(loadTemplateSwitchAction).mockResolvedValue({ plan: { ...PLAN, presets: ["ZZ another"], stamp: "s2" } });
    await confirm(props);
    expect(draw().error).toBe("Something here changed.");
    expect(text(draw())).toContain("ZZ another");
    expect(onClose).not.toHaveBeenCalled();
    vi.mocked(switchTemplateAction).mockRejectedValue(new Error("offline"));
    await confirm(draw());
    expect(draw().error).toContain("Could not reach the server");
  });
});
