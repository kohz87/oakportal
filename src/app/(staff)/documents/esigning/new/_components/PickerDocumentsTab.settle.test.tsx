import { beforeEach, describe, expect, it, vi } from "vitest";
import { PickerDocumentsTab } from "./PickerDocumentsTab";
import { usePickerDocuments, type PickerDocuments } from "./use-picker-documents";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("./use-picker-documents", () => ({ usePickerDocuments: vi.fn() }));

const state = (status: PickerDocuments["status"]): PickerDocuments => ({ status, rows: [], total: 0, page: 1, pageSize: 10, problem: "", answeredQuery: "", setPage: () => undefined, retry: () => undefined });

// The tab tells the panel when its list is known, so the panel can stop holding the old tab's height.
describe("PickerDocumentsTab settling", () => {
  const settled = vi.fn();
  const render = (status: PickerDocuments["status"]) => {
    vi.mocked(usePickerDocuments).mockReturnValue(state(status));
    slots.next = 0;
    PickerDocumentsTab({ source: "VAULT", companyId: null, query: "", onQuery: () => undefined, addedSourceIds: new Set(), busy: false, onPick: () => undefined, onSettled: settled });
  };
  beforeEach(() => {
    slots.values.length = 0;
    settled.mockReset();
  });

  it("stays quiet while loading, and settles when the list is done", () => {
    render("loading");
    expect(settled).not.toHaveBeenCalled();
    render("done");
    expect(settled).toHaveBeenCalledTimes(1);
  });

  it("settles when the list failed, so the panel is never left held", () => {
    render("loading");
    render("failed");
    expect(settled).toHaveBeenCalledTimes(1);
  });
});
