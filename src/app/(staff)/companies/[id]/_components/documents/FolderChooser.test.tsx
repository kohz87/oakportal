import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import { createSharePointFolderAction } from "../../actions/create-sharepoint-folder-action";
import { LibraryFolderBrowser } from "./LibraryFolderBrowser";
import { LibraryFolderResults } from "./LibraryFolderResults";
import { FolderChooser } from "./FolderChooser";
import { SuggestedFolders } from "./SuggestedFolders";

const state = vi.hoisted(() => ({
  slots: { values: [] as unknown[], next: 0 },
  searchActive: false,
  hasClientsFolder: true,
  createResult: { ok: true, error: "" } as { ok: boolean; error: string },
}));

// React's state and effects are stood in for (see tests/helpers/mock-react-hooks); a transition just runs its task.
vi.mock("react", async (original) => ({
  ...(await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), state.slots),
  useTransition: () => [false, (run: () => unknown) => void run()],
}));
vi.mock("./use-library-folders", () => ({
  useLibraryFolders: () => ({ status: "done", listing: null, trail: [], problem: "", open: () => undefined, jump: () => undefined, show: () => undefined, setPage: () => undefined, retry: () => undefined }),
}));
vi.mock("./use-library-search", () => ({
  useLibrarySearch: () => ({
    query: state.searchActive ? "kopi" : "",
    setQuery: () => undefined,
    active: state.searchActive,
    status: state.searchActive ? "loading" : "idle",
    hits: [],
    total: 0,
    page: 1,
    pageSize: 10,
    truncated: false,
    problem: "",
    setPage: () => undefined,
  }),
}));
vi.mock("../../actions/find-sharepoint-folders-action", () => ({
  findSharePointFoldersAction: async () => ({
    ok: true,
    candidates: {
      searchTerm: "ZZ UX TEST Kopi",
      hasClientsFolder: state.hasClientsFolder,
      clientsName: "Clients",
      choices: [],
      linkedFolderId: null,
      suggestedExists: false,
      newFolderName: "ZZ UX TEST Kopi",
    },
  }),
}));
vi.mock("../../actions/create-sharepoint-folder-action", () => ({ createSharePointFolderAction: vi.fn(async () => state.createResult) }));
vi.mock("../../actions/link-sharepoint-folder-action", () => ({ linkSharePointFolderAction: vi.fn(async () => ({ ok: true })) }));
vi.mock("../../actions/browse-sharepoint-library-action", () => ({ browseSharePointLibraryAction: vi.fn(async () => ({ ok: true })) }));
vi.mock("../../actions/search-sharepoint-library-action", () => ({ searchSharePointLibraryAction: vi.fn(async () => ({ ok: true })) }));
vi.mock("../../actions/create-sharepoint-library-folder-action", () => ({ createSharePointLibraryFolderAction: vi.fn(async () => ({ ok: true })) }));

// The chooser as a tree: the search box, and the suggestions and browser that a search hides. Pressing Create runs the action and reports its outcome.
describe("FolderChooser", () => {
  beforeEach(() => {
    state.slots.values.length = 0;
    state.searchActive = false;
    state.hasClientsFolder = true;
    state.createResult = { ok: true, error: "" };
    vi.mocked(createSharePointFolderAction).mockClear();
  });

  // Each call reads the hooks from the first slot again, as a render does.
  const render = (onDone: () => void) => {
    state.slots.next = 0;
    return FolderChooser({ companyId: "c1", onDone });
  };

  it("shows the search box for SharePoint folders", () => {
    const tree = render(() => undefined);
    expect(findElements(tree, (el) => el.props.placeholder === "Search SharePoint folders by name")).toHaveLength(1);
  });

  it("shows the suggestions and the browser when nothing is searched", async () => {
    render(() => undefined);
    await new Promise((resolve) => setTimeout(resolve, 0));
    const tree = render(() => undefined);
    expect(findElements(tree, (el) => el.type === SuggestedFolders)).toHaveLength(1);
    expect(findElements(tree, (el) => el.type === LibraryFolderBrowser)).toHaveLength(1);
  });

  it("hides the suggestions and the browser while searching, and shows the results", () => {
    state.searchActive = true;
    const tree = render(() => undefined);
    expect(findElements(tree, (el) => el.type === SuggestedFolders)).toHaveLength(0);
    expect(findElements(tree, (el) => el.type === LibraryFolderBrowser)).toHaveLength(0);
    expect(findElements(tree, (el) => el.type === LibraryFolderResults)).toHaveLength(1);
  });

  it("shows a failed create in words and does not finish", async () => {
    const onDone = vi.fn();
    render(onDone);
    await new Promise((resolve) => setTimeout(resolve, 0));
    const press = findElements(render(onDone), (el) => el.type === SuggestedFolders)[0]!;
    state.createResult = { ok: false, error: "Made-up refusal from the test." };
    press.props.onCreate();
    await new Promise((resolve) => setTimeout(resolve, 0));
    const alert = findElements(render(onDone), (el) => el.props.role === "alert")[0];
    expect(alert?.props.children).toBe("Made-up refusal from the test.");
    expect(onDone).not.toHaveBeenCalled();
  });

  it("finishes once a create succeeds", async () => {
    const onDone = vi.fn();
    render(onDone);
    await new Promise((resolve) => setTimeout(resolve, 0));
    findElements(render(onDone), (el) => el.type === SuggestedFolders)[0]!.props.onCreate();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("hides the search and the browser while there is no clients folder, and shows one loading line before that is known", async () => {
    state.hasClientsFolder = false;
    const first = render(() => undefined);
    expect(findElements(first, (el) => el.props.role === "status")).toHaveLength(1);
    expect(findElements(first, (el) => el.type === LibraryFolderBrowser)).toHaveLength(0);
    await new Promise((resolve) => setTimeout(resolve, 0));
    const tree = render(() => undefined);
    expect(findElements(tree, (el) => el.type === SuggestedFolders)).toHaveLength(1);
    expect(findElements(tree, (el) => el.type === LibraryFolderBrowser)).toHaveLength(0);
    expect(findElements(tree, (el) => el.props.placeholder === "Search SharePoint folders by name")).toHaveLength(0);
  });
});
