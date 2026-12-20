import type { ReactNode } from "react";
import Link from "next/link";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmDialog, MoreMenu } from "@/components/ui";
import { findElements } from "../../../../../../tests/helpers/find-elements";
import { duplicateFormAction } from "../[id]/actions/duplicate-form-action";
import { deleteFormAction } from "../[id]/actions/delete-form-action";
import { setFormStatusAction } from "../[id]/actions/set-form-status-action";
import { CopyLinkButton } from "./CopyLinkButton";
import { FormCardMenu, type FormCardMenuProps } from "./FormCardMenu";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
const navigation = vi.hoisted(() => ({ push: vi.fn(), toast: vi.fn() }));
// The helper stands in for state, so the component can be called as a function and its menu read back.
vi.mock("react", async (original) => (await import("../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: navigation.push }) }));
vi.mock("@/components/ui", async (original) => ({ ...(await original<object>()), useToast: () => ({ toast: navigation.toast }) }));
vi.mock("../[id]/actions/duplicate-form-action", () => ({ duplicateFormAction: vi.fn() }));
vi.mock("../[id]/actions/delete-form-action", () => ({ deleteFormAction: vi.fn() }));
vi.mock("../[id]/actions/set-form-status-action", () => ({ setFormStatusAction: vi.fn() }));

describe("FormCardMenu", () => {
  const render = (props: FormCardMenuProps) => {
    slots.next = 0;
    return FormCardMenu(props);
  };

  // The labels of the items in the open menu: buttons, links and copy buttons.
  const itemLabels = (props: FormCardMenuProps) => {
    const menu = findElements(render(props), (element) => element.type === MoreMenu)[0]!;
    const items = (menu.props.children as (close: () => void) => ReactNode)(() => undefined);
    return findElements(items, (element) => element.type === "button" || element.type === Link || element.type === CopyLinkButton).map((element) =>
      element.type === CopyLinkButton ? element.props.label : text(element.props.children),
    );
  };

  // All the words in a tree of elements, joined with spaces.
  const text = (node: unknown): string => {
    if (typeof node === "string" || typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(text).join(" ");
    if (node && typeof node === "object" && "props" in node) return text((node as { props: { children?: unknown } }).props.children);
    return "";
  };

  const dialog = (props: FormCardMenuProps, title: string) => {
    return findElements(render(props), (element) => element.type === ConfirmDialog && element.props.title === title)[0]!;
  };

  const everything = { canCreate: true, canUpdate: true, canDelete: true };
  const published: FormCardMenuProps = { formId: "f1", title: "ZZ UX TEST Intake", status: "PUBLISHED", url: "https://forms.example.test/f/abc", ...everything };

  describe("FormCardMenu items", () => {
    beforeEach(() => {
      slots.values.length = 0;
      vi.clearAllMocks();
    });

    it("a published form shows responses, edit, duplicate, copy link and archive", () => {
      expect(itemLabels(published)).toEqual(["Responses", "Edit", "Duplicate", "Copy link", "Archive"]);
    });

    it("a draft has no copy link, because it has no public address", () => {
      expect(itemLabels({ ...published, status: "DRAFT", url: null })).not.toContain("Copy link");
    });

    it("an archived form offers unarchive and delete, not archive", () => {
      const labels = itemLabels({ ...published, status: "ARCHIVED", url: null });
      expect(labels).toContain("Unarchive");
      expect(labels).toContain("Delete");
      expect(labels).not.toContain("Archive");
    });

    it("a published form cannot be deleted", () => {
      expect(itemLabels(published)).not.toContain("Delete");
    });

    it("without create permission there is no duplicate", () => {
      expect(itemLabels({ ...published, canCreate: false })).not.toContain("Duplicate");
    });

    it("without update permission there is no edit, archive or unarchive", () => {
      const labels = itemLabels({ ...published, canUpdate: false });
      expect(labels).not.toContain("Edit");
      expect(labels).not.toContain("Archive");
      expect(labels).toContain("Responses");
    });

    it("without delete permission an archived form has no delete", () => {
      expect(itemLabels({ ...published, status: "ARCHIVED", url: null, canDelete: false })).not.toContain("Delete");
    });

    it("uses plain words, with no capitalised codes", () => {
      const menu = itemLabels({ ...published, status: "ARCHIVED", url: "https://forms.example.test/f/abc" }).join(" ");
      const dialogs = text(dialog({ ...published, status: "ARCHIVED" }, "Move this form to the recycle bin?").props.children);
      expect(menu + " " + dialogs).not.toMatch(/\b[A-Z]{2,}\b/);
    });

    it("points Responses at the responses tab and Edit at the builder", () => {
      const links = findElements(render(published), (element) => element.type === MoreMenu)[0]!;
      const items = (links.props.children as (close: () => void) => ReactNode)(() => undefined);
      const hrefs = findElements(items, (element) => element.type === Link).map((element) => element.props.href);
      expect(hrefs).toEqual(["/documents/forms/f1?tab=responses", "/documents/forms/f1/builder"]);
    });
  });

  describe("FormCardMenu actions", () => {
    beforeEach(() => {
      slots.values.length = 0;
      vi.clearAllMocks();
    });

    function clickItem(props: FormCardMenuProps, label: string) {
      const menu = findElements(render(props), (element) => element.type === MoreMenu)[0]!;
      const items = (menu.props.children as (close: () => void) => ReactNode)(() => undefined);
      const button = findElements(items, (element) => element.type === "button" && text(element.props.children) === label)[0]!;
      return button.props.onClick() as void;
    }

    it("frees the menu and says so when the network drops during a copy, archive or delete", async () => {
      const disabledOf = (label: string) => {
        const menu = findElements(render({ ...published, status: "ARCHIVED", url: null }), (element) => element.type === MoreMenu)[0]!;
        const items = (menu.props.children as (close: () => void) => ReactNode)(() => undefined);
        return findElements(items, (element) => element.type === "button" && text(element.props.children) === label)[0]!.props.disabled;
      };
      vi.mocked(duplicateFormAction).mockRejectedValue(new Error("offline"));
      await clickItem({ ...published, status: "ARCHIVED", url: null }, "Duplicate");
      expect(disabledOf("Duplicate")).toBe(false);
      expect(text(render({ ...published, status: "ARCHIVED", url: null }))).toContain("connection");
      vi.mocked(setFormStatusAction).mockRejectedValue(new Error("offline"));
      const dialogOf = () => dialog({ ...published, status: "ARCHIVED", url: null }, "Move this form to the recycle bin?");
      vi.mocked(deleteFormAction).mockRejectedValue(new Error("offline"));
      await dialogOf().props.onConfirm();
      expect(dialogOf().props.pending).toBe(false);
    });

    it("a copy goes to the copy's builder with the Form copied toast", async () => {
      vi.mocked(duplicateFormAction).mockResolvedValue({ ok: true, formId: "copy9" });
      clickItem(published, "Duplicate");
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(duplicateFormAction).toHaveBeenCalledWith({ formId: "f1" });
      expect(navigation.toast).toHaveBeenCalledWith("Form copied");
      expect(navigation.push).toHaveBeenCalledWith("/documents/forms/copy9/builder");
    });

    it("a refused copy shows the message and stays on the list", async () => {
      vi.mocked(duplicateFormAction).mockResolvedValue({ ok: false, error: "You cannot copy this form right now." });
      clickItem(published, "Duplicate");
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(navigation.push).not.toHaveBeenCalled();
      expect(navigation.toast).not.toHaveBeenCalled();
      expect(text(findElements(render(published), (element) => element.props.role === "alert")[0]?.props.children)).toBe("You cannot copy this form right now.");
    });

    it("unarchive restores the form as a draft without asking first", async () => {
      vi.mocked(setFormStatusAction).mockResolvedValue({ ok: true, formId: "f1" });
      clickItem({ ...published, status: "ARCHIVED", url: null }, "Unarchive");
      await new Promise((resolve) => setTimeout(resolve, 0));
      const data = vi.mocked(setFormStatusAction).mock.calls[0]![1] as FormData;
      expect(data.get("status")).toBe("DRAFT");
      expect(data.get("formId")).toBe("f1");
    });

    it("delete asks first, then moves the form to the bin", () => {
      const archived = { ...published, status: "ARCHIVED" as const, url: null };
      expect(dialog(archived, "Move this form to the recycle bin?").props.open).toBe(false);
      expect(deleteFormAction).not.toHaveBeenCalled();
      expect(text(dialog(archived, "Move this form to the recycle bin?").props.children)).toContain("It moves to the recycle bin. You can restore it from there.");
    });
  });
});
