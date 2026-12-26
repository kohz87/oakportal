import Link from "next/link";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MoreMenu } from "@/components/ui";
import { findElements } from "../../../../../../tests/helpers/find-elements";
import { duplicateTemplateAction } from "../actions/duplicate-template-action";
import { MoveToBinDialog } from "../../bin/_components/MoveToBinDialog";
import { TemplateSwitchDialog } from "./TemplateSwitchDialog";
import { TemplateMoreMenu, type TemplateMoreMenuProps } from "./TemplateMoreMenu";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
const toast = vi.hoisted(() => vi.fn());
const work = vi.hoisted(() => ({ done: Promise.resolve() as Promise<unknown> }));
vi.mock("react", async (original) => ({
  ...(await import("../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots),
  useTransition: () => [false, (run: () => Promise<unknown>) => void (work.done = run())],
}));
vi.mock("@/components/ui", async (original) => ({ ...(await original<object>()), useToast: () => ({ toast }) }));
vi.mock("../../bin/_components/MoveToBinDialog", () => ({ MoveToBinDialog: () => null }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("./TemplateSwitchDialog", () => ({ TemplateSwitchDialog: () => null }));
vi.mock("../actions/duplicate-template-action", () => ({ duplicateTemplateAction: vi.fn() }));

describe("TemplateMoreMenu", () => {
  const PROPS: TemplateMoreMenuProps = { templateId: "t1", name: "ZZ UX TEST Notice", editHref: "/setup/templates/t1", historyHref: "/setup/templates/t1/history", canDuplicate: true };
  const draw = (props = PROPS) => {
    slots.next = 0;
    return TemplateMoreMenu(props);
  };
  const items = (props = PROPS) => {
    const menu = findElements(draw(props), (element) => element.type === MoreMenu)[0]!;
    return (menu.props.children as (close: () => void) => ReactNode)(() => undefined);
  };
  const duplicate = async () => {
    (findElements(items(), (element) => element.type === "button")[0]!.props.onClick as () => void)();
    await work.done;
  };
  const copyLink = () => findElements(draw(), (element) => element.type === Link)[0];

  beforeEach(() => {
    slots.values.length = 0;
    vi.clearAllMocks();
  });

  it("has Edit only when given the editor's address", () => {
    expect(findElements(items(), (element) => element.type === Link)[0]!.props.href).toBe("/setup/templates/t1");
    expect(findElements(items({ ...PROPS, editHref: undefined, historyHref: undefined }), (element) => element.type === Link)).toHaveLength(0);
  });

  it("has History for someone who may only read templates, and no Duplicate", () => {
    const reader = items({ ...PROPS, editHref: undefined, canDuplicate: false });
    expect(findElements(reader, (element) => element.type === Link).map((link) => link.props.href)).toEqual(["/setup/templates/t1/history"]);
    expect(findElements(reader, (element) => element.type === "button")).toHaveLength(0);
  });

  it("opens the switch dialog from Turn on or Turn off, and has neither for someone who may not change templates", () => {
    const last = (props: TemplateMoreMenuProps) => findElements(items(props), (element) => element.type === "button").at(-1)!;
    const dialogs = (props: TemplateMoreMenuProps) => findElements(draw(props), (element) => element.type === TemplateSwitchDialog);
    expect(last(PROPS).props.children).toBe("Duplicate");
    const props = { ...PROPS, switchKind: "off" as const };
    expect(last(props).props.children).toBe("Turn off");
    expect(dialogs(props)).toHaveLength(0);
    (last(props).props.onClick as () => void)();
    expect(dialogs(props)[0]!.props.templateId).toBe("t1");
  });

  it("asks before it moves the template to the recycle bin, for people who may delete", () => {
    const props = { ...PROPS, canDelete: true };
    const dialogs = () => findElements(draw(props), (element) => element.type === MoveToBinDialog);
    const last = findElements(items(props), (element) => element.type === "button").at(-1)!;
    expect(last.props.children).toBe("Move to recycle bin");
    expect(dialogs()).toHaveLength(0);
    (last.props.onClick as () => void)();
    expect(dialogs()[0]!.props).toMatchObject({ kind: "template", items: [{ id: "t1", name: "ZZ UX TEST Notice" }] });
  });

  it("opens the copy by pressing a link, which the unsaved-changes guard can stop", async () => {
    vi.mocked(duplicateTemplateAction).mockResolvedValue({ ok: true, id: "t2" });
    expect(copyLink()).toBeUndefined();
    await duplicate();
    expect(duplicateTemplateAction).toHaveBeenCalledWith("t1");
    expect(toast).toHaveBeenCalledWith("Duplicated. The copy is on its own from now on.");
    // Nothing is really drawn here, so the link's ref is filled by hand; the next copy then presses it.
    const link = copyLink()!;
    expect(link.props.href).toBe("/setup/templates/t2");
    const click = vi.fn();
    (link.props.ref as { current: unknown }).current = { click };
    vi.mocked(duplicateTemplateAction).mockResolvedValue({ ok: true, id: "t3" });
    await duplicate();
    expect(copyLink()!.props.href).toBe("/setup/templates/t3");
    expect(click).toHaveBeenCalledTimes(1);
  });

  it("says why when it is refused or the server cannot be reached, and goes nowhere", async () => {
    vi.mocked(duplicateTemplateAction).mockResolvedValue({ ok: false, error: "Its file is missing." });
    await duplicate();
    expect(toast).toHaveBeenLastCalledWith("Its file is missing.");
    vi.mocked(duplicateTemplateAction).mockRejectedValue(new Error("offline"));
    await duplicate();
    expect(toast).toHaveBeenLastCalledWith("Could not reach the server. Check your connection and try again.");
    expect(copyLink()).toBeUndefined();
  });
});
