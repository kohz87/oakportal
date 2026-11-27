import "./load-test-env";
import { describe, expect, it } from "vitest";
import { archivePartial } from "@/server/templates/archive-partial";
import { createPartialFromName } from "@/server/templates/create-partial-from-name";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "DELETE"][] = [
  ["partials", "CREATE"],
  ["partials", "READ"],
  ["partials", "UPDATE"],
  ["partials", "DELETE"],
];

describe("create a partial from a typed name (integration)", () => {
  it("adds -2, -3 when the reference is taken, even by an archived partial", async () => {
    const user = await makeVaultUser("partial-from-name", GRANTS);
    const first = await createPartialFromName(user.ctx, "Annual Return");
    expect(first.value.name).toBe("annual-return");
    await archivePartial(user.ctx, first.value.id);
    const second = await createPartialFromName(user.ctx, "annual return!");
    expect(second.value.name).toBe("annual-return-2");
    const third = await createPartialFromName(user.ctx, "Annual-Return");
    expect(third.value.name).toBe("annual-return-3");
    expect(third.value.displayName).toBe("Annual-Return");
  });

  it("gives names with no Latin letters or digits their own random reference", async () => {
    const user = await makeVaultUser("partial-from-cjk", GRANTS);
    const a = await createPartialFromName(user.ctx, "年度申报");
    const b = await createPartialFromName(user.ctx, "年度申报");
    expect(a.value.name).toMatch(/^partial-[0-9a-f]{6}$/);
    expect(b.value.name).toMatch(/^partial-[0-9a-f]{6}$/);
    expect(a.value.name).not.toBe(b.value.name);
  });
});
