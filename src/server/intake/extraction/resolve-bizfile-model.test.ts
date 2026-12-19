import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";

const provider = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/lib/ai/get-ai-provider", () => ({ getAiProvider: provider.get }));

import { resolveBizfileModel } from "./resolve-bizfile-model";

beforeEach(() => vi.clearAllMocks());

describe("resolveBizfileModel", () => {
  it("asks nothing of the connector for Auto", async () => {
    expect(await resolveBizfileModel({} as never, "auto")).toBeUndefined();
    expect(provider.get).not.toHaveBeenCalled();
  });

  it("lets the read report 'not configured' when there is no connector, or several and none is the default", async () => {
    for (const code of ["AI_NOT_SET_UP", "AI_NEEDS_DEFAULT"]) {
      provider.get.mockRejectedValueOnce(new AppError("x", code, 422));
      expect(await resolveBizfileModel({} as never, "fast" as never)).toBeUndefined();
    }
  });

  it("passes any other connector error on", async () => {
    provider.get.mockRejectedValueOnce(new AppError("settings incomplete", "AI_INVALID", 422));
    await expect(resolveBizfileModel({} as never, "fast" as never)).rejects.toMatchObject({ code: "AI_INVALID" });
  });
});
