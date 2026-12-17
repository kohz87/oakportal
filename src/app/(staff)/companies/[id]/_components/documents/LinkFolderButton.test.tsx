import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import { FolderChooser } from "./FolderChooser";
import { LinkFolderButton } from "./LinkFolderButton";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
// The helper stands in for state and effects; useCallback is handed back as it is.
vi.mock("react", async (original) => ({
  ...(await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots),
  useCallback: (callback: unknown) => callback,
}));
vi.mock("./FolderChooser", () => ({ FolderChooser: () => null }));

describe("LinkFolderButton", () => {
  const onLinked = vi.fn();
  const button = () => {
    slots.next = 0;
    return LinkFolderButton({ companyId: "c1", label: "Link a folder", onLinked });
  };

  beforeEach(() => {
    slots.values.length = 0;
    vi.clearAllMocks();
  });

  it("closes the dialog and tells the caller once a folder is linked", () => {
    findElements(button(), (element) => typeof element.props.onClick === "function")[0]!.props.onClick();
    findElements(button(), (element) => element.type === FolderChooser)[0]!.props.onDone();
    expect(onLinked).toHaveBeenCalledTimes(1);
    expect(findElements(button(), (element) => element.type === FolderChooser)).toHaveLength(0);
  });
});
