import { beforeEach, describe, expect, it, vi } from "vitest";
import { browseSharePointLibraryAction } from "../../actions/browse-sharepoint-library-action";
import { useLibraryFolders } from "./use-library-folders";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("../../actions/browse-sharepoint-library-action", () => ({ browseSharePointLibraryAction: vi.fn() }));

const answer = (folderItemId: string | undefined, page: number, withTrail: boolean) => {
  const id = folderItemId ?? "clients";
  const trail = withTrail ? [{ id, name: "ZZ " + id }] : [];
  return { ok: true as const, listing: { trail, folder: { id, name: "ZZ " + id }, folders: [], total: 30, page, pageSize: 10, truncated: false } };
};

describe("useLibraryFolders", () => {
  const use = () => {
    slots.next = 0;
    return useLibraryFolders("c1");
  };
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  const asked = () => vi.mocked(browseSharePointLibraryAction).mock.calls.at(-1)!.slice(1);

  beforeEach(() => {
    slots.values.length = 0;
    vi.mocked(browseSharePointLibraryAction).mockReset();
    vi.mocked(browseSharePointLibraryAction).mockImplementation(async (_company, folder, page, withTrail = true) => answer(folder, page, withTrail));
  });

  it("asks for another page without the path, and keeps the path it has", async () => {
    use();
    await settle();
    use().setPage(2);
    use();
    await settle();
    expect(asked()).toEqual([undefined, 2, false]);
    expect(use().trail).toEqual([{ id: "clients", name: "ZZ clients" }]);
  });

  it("reads the path again for a folder opened from a search, even one read before", async () => {
    use();
    await settle();
    use().show("a", "ZZ a");
    use();
    await settle();
    vi.mocked(browseSharePointLibraryAction).mockResolvedValueOnce({ ok: false, error: "Made-up failure.", fieldErrors: {} });
    use().open("b", "ZZ b");
    use();
    await settle();
    use().show("a", "ZZ a");
    use();
    await settle();
    expect(asked()).toEqual(["a", 1, true]);
    expect(use().trail).toEqual([{ id: "a", name: "ZZ a" }]);
  });

  it("never shows the path of the folder before when a search hit fails to open", async () => {
    use();
    await settle();
    const listing = answer("b", 1, true).listing;
    vi.mocked(browseSharePointLibraryAction).mockResolvedValueOnce({ ok: true, listing: { ...listing, trail: [{ id: "clients", name: "ZZ clients" }, { id: "b", name: "ZZ b" }] } });
    use().open("b", "ZZ b");
    use();
    await settle();
    vi.mocked(browseSharePointLibraryAction).mockResolvedValueOnce({ ok: false, error: "Made-up failure.", fieldErrors: {} });
    use().show("a", "ZZ a");
    use();
    await settle();
    expect(use().trail.map((crumb) => crumb.id)).toEqual(["clients", "a"]);
  });
});
