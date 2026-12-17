import { describe, expect, it, vi } from "vitest";
import { deleteGeneratedAction } from "./delete-generated-action";

const mocks = vi.hoisted(() => ({ flash: vi.fn(), redirect: vi.fn(), remove: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect, unstable_rethrow: () => undefined }));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/ui/set-flash-message", () => ({ setFlashMessage: mocks.flash }));
vi.mock("@/server/generation/delete-generated-document", () => ({ deleteGeneratedDocument: mocks.remove }));

describe("deleteGeneratedAction", () => {
  it("leaves a one-time message and opens the plain list, so a reload does not repeat it", async () => {
    const data = new FormData();
    data.set("documentId", "d1");
    data.set("reason", "ZZ UX TEST reason");
    await deleteGeneratedAction(null, data);
    expect(mocks.flash).toHaveBeenCalledWith("document-deleted");
    expect(mocks.redirect).toHaveBeenCalledWith("/documents/generated");
  });
});
