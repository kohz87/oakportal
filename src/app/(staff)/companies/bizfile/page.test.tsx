import { describe, expect, it, vi } from "vitest";
import { BizfileUploadScreen } from "./_components/BizfileUploadScreen";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../../_shared/read-company-scope", () => ({ readCompanyScope: async () => "c1" }));
vi.mock("../../_shared/load-company-choices", () => ({
  loadCompanyChoices: async () => [{ value: "c1", label: "Kopi Lane Holdings Pte. Ltd." }],
}));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => true }));
vi.mock("./_components/BizfileUploadScreen", () => ({ BizfileUploadScreen: () => null }));

import Page from "./page";

describe("BizFile upload page", () => {
  it("starts fresh when the top-bar company changes", async () => {
    const tree = await Page({});
    const screen = [tree.props.children].flat().find((child) => child?.type === BizfileUploadScreen);
    expect(screen?.key).toBe("c1");
    expect(screen?.props.scopeCompanyId).toBe("c1");
  });
  it("opens on New company for ?for=new, with a key of its own", async () => {
    const tree = await Page({ searchParams: Promise.resolve({ for: "new" }) });
    const screen = [tree.props.children].flat().find((child) => child?.type === BizfileUploadScreen);
    expect(screen?.props.startWithNew).toBe(true);
    expect(screen?.props.canCreateCompany).toBe(true);
    expect(screen?.key).toBe("c1-new");
  });
});
