import { describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import type { VaultDb } from "./vault-db";

vi.mock("@/lib/workspace/load-user-names", () => ({ loadUserNames: async () => new Map() }));

import { loadVaultHistory } from "./load-vault-history";
import { VAULT_HISTORY_LIMIT } from "./vault-constants";

const dbWith = (count: number) =>
  ({
    documentStateEvent: {
      findMany: async ({ take }: { take: number }) => Array.from({ length: Math.min(count, take) }, (_, i) => ({ id: "e" + i, eventType: "UPDATED", fromState: null, toState: null, reason: null, actorUserId: null, createdAt: new Date() })),
    },
  }) as unknown as VaultDb;

describe("loadVaultHistory", () => {
  // Regression: a history longer than the limit stopped there without a word.
  it("lists at most the limit, and says so only when older entries were left out", async () => {
    for (const [count, cut] of [[0, false], [VAULT_HISTORY_LIMIT, false], [VAULT_HISTORY_LIMIT + 1, true]] as const) {
      const history = await loadVaultHistory({} as Ctx, dbWith(count), "d1");
      expect(history.events).toHaveLength(Math.min(count, VAULT_HISTORY_LIMIT));
      expect(history.cut).toBe(cut);
    }
  });
});
