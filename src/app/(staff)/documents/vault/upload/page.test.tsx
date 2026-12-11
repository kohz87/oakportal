import { describe, expect, it, vi } from "vitest";
import { loadCompanyChoices } from "../../../_shared/load-company-choices";
import { VaultUploadPanel } from "./_components/VaultUploadPanel";

const state = vi.hoisted(() => ({ scope: undefined as string | undefined }));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../../../_shared/read-company-scope", () => ({ readCompanyScope: async () => state.scope }));
vi.mock("../../../_shared/load-company-choices", () => ({
  loadCompanyChoices: vi.fn(async () => [{ value: "c1", label: "Kopi Lane Holdings Pte. Ltd." }]),
}));
vi.mock("@/server/vault/financial/list-financial-model-options", () => ({
  listFinancialModelOptions: async () => ({ models: [] }),
}));
vi.mock("./_components/VaultUploadPanel", () => ({ VaultUploadPanel: () => null }));

import Page from "./page";

describe("vault upload page", () => {
  it("preselects the top-bar company", async () => {
    state.scope = "c1";
    const tree = await Page();
    const panel = [tree.props.children].flat().find((child) => child?.type === VaultUploadPanel);
    expect(panel?.props.initialCompanyId).toBe("c1");
    expect(loadCompanyChoices).toHaveBeenCalledWith(expect.anything(), ["c1"]);
  });

  it("does not rebuild the panel, and so lose listed files, when the top-bar company changes", async () => {
    state.scope = "c1";
    const tree = await Page();
    const panel = [tree.props.children].flat().find((child) => child?.type === VaultUploadPanel);
    expect(panel?.key).toBeNull();
  });

  it("starts blank when no company is set in the top bar", async () => {
    state.scope = undefined;
    const tree = await Page();
    const panel = [tree.props.children].flat().find((child) => child?.type === VaultUploadPanel);
    expect(panel?.props.initialCompanyId).toBe("");
  });

  it("starts blank when the top-bar company is not in the choices", async () => {
    state.scope = "gone";
    const tree = await Page();
    const panel = [tree.props.children].flat().find((child) => child?.type === VaultUploadPanel);
    expect(panel?.props.initialCompanyId).toBe("");
  });
});
