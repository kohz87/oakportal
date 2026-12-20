import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../tests/helpers/find-elements";

const state = vi.hoisted(() => ({ slots: { values: [] as unknown[], next: 0 } }));
// State is kept in slots (see tests/helpers/mock-react-hooks); a transition just runs its task.
vi.mock("react", async (original) => ({
  ...(await import("../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), state.slots),
  useTransition: () => [false, (run: () => unknown) => void run()],
}));
vi.mock("../actions/create-option-preset-action", () => ({ createOptionPresetAction: vi.fn() }));
vi.mock("../actions/replace-option-preset-action", () => ({ replaceOptionPresetAction: vi.fn() }));
vi.mock("../actions/rename-option-preset-action", () => ({ renameOptionPresetAction: vi.fn() }));
vi.mock("../actions/delete-option-preset-action", () => ({ deleteOptionPresetAction: vi.fn() }));

import { renameOptionPresetAction } from "../actions/rename-option-preset-action";
import { PresetListRow, type PresetListSummary } from "./PresetListRow";

const base: PresetListSummary = {
  id: "list_1",
  name: "Made up list",
  optionCount: 2,
  isProtected: false,
  canReplace: true,
  canRename: true,
  usage: 0,
};

function html(preset: PresetListSummary): string {
  return renderToStaticMarkup(<PresetListRow preset={preset} onChanged={() => {}} />);
}

describe("PresetListRow", () => {
  it("shows the usage count", () => {
    expect(html({ ...base, usage: 3 })).toContain("Used by 3 questions");
    expect(html(base)).toContain("Not used");
  });

  it("delete is disabled with the reason when in use", () => {
    const markup = html({ ...base, usage: 3 });
    expect(markup).toMatch(/disabled[^>]*>Delete|Delete<\/button>/);
    expect(markup).toContain("Used by 3 questions");
  });

  it("rename and replace are hidden for built-in lists", () => {
    const markup = html({ ...base, isProtected: true, canRename: false, canReplace: false });
    expect(markup).not.toContain("Replace with CSV");
    expect(markup).toContain("Built-in lists cannot be renamed");
  });

  it("SSIC row shows the setup link and no replace", () => {
    const markup = html({ ...base, name: "SSIC 2025", isProtected: true, canReplace: false, canRename: false, managedElsewhereHref: "/setup/ssic" });
    expect(markup).toContain("Manage the codes on the setup page");
    expect(markup).not.toContain("Replace with CSV");
  });

  describe("rename", () => {
    beforeEach(() => {
      state.slots.values.length = 0;
      vi.mocked(renameOptionPresetAction).mockReset();
      vi.mocked(renameOptionPresetAction).mockResolvedValue({ ok: true } as never);
    });

    // Each call reads the hooks from the first slot again, as a render does.
    const render = (onChanged: () => void = () => {}) => {
      state.slots.next = 0;
      return PresetListRow({ preset: base, onChanged });
    };
    const renameBox = (tree: ReturnType<typeof render>) => findElements(tree, (el) => el.props["aria-label"] === "Name for Made up list")[0];
    const startRename = () => {
      findElements(render(), (el) => el.props.children === "Rename" && !el.props.disabled)[0]!.props.onClick();
    };
    const key = (name: string) => ({ key: name });

    it("saves on Enter", async () => {
      const onChanged = vi.fn();
      startRename();
      renameBox(render(onChanged))!.props.onChange({ target: { value: "ZZ UX TEST new name" } });
      renameBox(render(onChanged))!.props.onKeyDown(key("Enter"));
      await vi.waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
      expect(renameOptionPresetAction).toHaveBeenCalledWith({ presetId: "list_1", name: "ZZ UX TEST new name" });
      expect(renameBox(render(onChanged))).toBeUndefined();
    });

    it("cancels on Escape and restores the name", () => {
      startRename();
      renameBox(render())!.props.onChange({ target: { value: "ZZ UX TEST abandoned" } });
      expect(renameBox(render())!.props.value).toBe("ZZ UX TEST abandoned");
      renameBox(render())!.props.onKeyDown(key("Escape"));
      expect(renameBox(render())).toBeUndefined();
      expect(renameOptionPresetAction).not.toHaveBeenCalled();
      startRename();
      expect(renameBox(render())!.props.value).toBe("Made up list");
    });

    it("keeps rename mode and shows the error when the save fails", async () => {
      vi.mocked(renameOptionPresetAction).mockResolvedValue({ ok: false, error: "ZZ UX TEST name taken" } as never);
      startRename();
      renameBox(render())!.props.onKeyDown(key("Enter"));
      await vi.waitFor(() => expect(renameOptionPresetAction).toHaveBeenCalled());
      const tree = render();
      expect(renameBox(tree)).toBeDefined();
      expect(findElements(tree, (el) => el.props.role === "alert")[0]!.props.children).toBe("ZZ UX TEST name taken");
    });
  });
});
