import "./load-test-env";
import { beforeAll, describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { addShareholder } from "@/server/companies/add-shareholder";
import { createCompany } from "@/server/companies/create-company";
import { updateShareholder } from "@/server/companies/update-shareholder";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

async function tenant(label: string) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, [
    ["companies", "READ"],
    ["companies", "CREATE"],
    ["companies", "UPDATE"],
  ]);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return personCtx(user.id, ws.id, role.id);
}

const holder = (companyId: string, name: string, percentageHeld: string, extra: object = {}) => ({
  companyId,
  name,
  numberOfShares: "100",
  percentageHeld,
  ...extra,
});

describe("shareholder total", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("refuses an added holding that takes the total past 100 and says what is already held", async () => {
    const ctx = await tenant("sh-total-add");
    const company = await createCompany(ctx, { uen: "202699101A", name: "Total Add Holdings" });
    await addShareholder(ctx, holder(company.id, "First holder", "60"));
    await addShareholder(ctx, holder(company.id, "Second holder", "40"));
    const error = await addShareholder(ctx, holder(company.id, "Third holder", "0.01")).catch((e) => e);
    expect(error).toBeInstanceOf(ValidationError);
    expect(error.fieldErrors.percentageHeld[0]).toContain("already hold 100%");
  });

  it("does not count former shareholders, and holdings without a percentage", async () => {
    const ctx = await tenant("sh-total-former");
    const company = await createCompany(ctx, { uen: "202699102A", name: "Former Holdings" });
    await addShareholder(ctx, holder(company.id, "Gone holder", "90", { isCurrent: false }));
    await addShareholder(ctx, { companyId: company.id, name: "No percentage", numberOfShares: "5" });
    await expect(addShareholder(ctx, holder(company.id, "New holder", "100"))).resolves.toMatchObject({ name: "New holder" });
  });

  it("refuses an update that takes the total past 100 and leaves the row unchanged", async () => {
    const ctx = await tenant("sh-total-update");
    const company = await createCompany(ctx, { uen: "202699103A", name: "Update Holdings" });
    await addShareholder(ctx, holder(company.id, "Big holder", "70"));
    const small = await addShareholder(ctx, holder(company.id, "Small holder", "20"));
    await expect(
      updateShareholder(ctx, { companyId: company.id, shareholderId: small.id, percentageHeld: "40" }),
    ).rejects.toThrow(/at most 30%/);
    await expect(
      updateShareholder(ctx, { companyId: company.id, shareholderId: small.id, percentageHeld: "30" }),
    ).resolves.toMatchObject({ percentageHeld: "30" });
  });

  it("lets only one of two saves made at the same moment take the total past 100", async () => {
    const ctx = await tenant("sh-total-race");
    const company = await createCompany(ctx, { uen: "202699105A", name: "Race Holdings" });
    const outcomes = await Promise.allSettled([
      addShareholder(ctx, holder(company.id, "Racer one", "60")),
      addShareholder(ctx, holder(company.id, "Racer two", "60")),
    ]);
    expect(outcomes.filter((outcome) => outcome.status === "fulfilled")).toHaveLength(1);
    expect(outcomes.filter((outcome) => outcome.status === "rejected")).toHaveLength(1);
  });

  it("refuses a new company whose shareholders add up to more than 100", async () => {
    const ctx = await tenant("sh-total-create");
    const error = await createCompany(ctx, {
      uen: "202699104A",
      name: "Create Holdings",
      shareholders: [
        { name: "One", numberOfShares: "1", percentageHeld: "70" },
        { name: "Two", numberOfShares: "1", percentageHeld: "40" },
      ],
    }).catch((e) => e);
    expect(error).toBeInstanceOf(ValidationError);
    expect(Object.keys(error.fieldErrors)).toEqual(["shareholders.1.percentageHeld"]);
  });
});
