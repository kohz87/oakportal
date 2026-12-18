import { beforeEach, describe, expect, it, vi } from "vitest";
import { listPickerDocumentsAction } from "../actions/list-picker-documents-action";
import { usePickerDocuments } from "./use-picker-documents";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("../actions/list-picker-documents-action", () => ({
  listPickerDocumentsAction: vi.fn(async ({ page }: { page: number }) => ({ ok: true, documents: { rows: [], total: 40, page, pageSize: 10 } })),
}));

describe("usePickerDocuments", () => {
  const use = (query: string) => {
    slots.next = 0;
    return usePickerDocuments("VAULT", "c1", query);
  };
  const asked = () => vi.mocked(listPickerDocumentsAction).mock.calls.at(-1)![0];
  const settle = () => new Promise((resolve) => setTimeout(resolve, 350));

  beforeEach(() => {
    slots.values.length = 0;
    vi.clearAllMocks();
  });

  it("goes back to page 1 for a new search, and clearing it does not bring the old page back", async () => {
    use("").setPage(3);
    use("");
    await settle();
    expect(asked()).toMatchObject({ query: "", page: 3 });
    use("deed");
    use("deed");
    await settle();
    expect(asked()).toMatchObject({ query: "deed", page: 1 });
    use("");
    use("");
    await settle();
    expect(asked()).toMatchObject({ query: "", page: 1 });
  });
});
