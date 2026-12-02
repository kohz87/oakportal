import { describe, expect, it } from "vitest";
import { agreementDraftBodySchema } from "./schemas";

function messageFor(input: Record<string, unknown>, field: string): string[] {
  const result = agreementDraftBodySchema.safeParse(input);
  return (result.error?.issues ?? []).filter((issue) => issue.path.join(".") === field).map((issue) => issue.message);
}

describe("agreement date messages", () => {
  it("says what is missing for an empty date and shows a real example for an impossible one", () => {
    expect(messageFor({ agreementDate: "" }, "agreementDate")).toEqual(["Enter the agreement date."]);
    expect(messageFor({}, "agreementDate")).toEqual(["Enter the agreement date."]);
    expect(messageFor({ agreementDate: "2027-02-31" }, "agreementDate")).toEqual(["Enter a real date, like 15 Mar 2027."]);
  });
});
