import { describe, expect, it } from "vitest";
import { linkResponseSchema } from "./link-response-schema";

describe("linkResponseSchema", () => {
  it("accepts null as a removal and a missing key as leave-alone", () => {
    expect(linkResponseSchema.safeParse({ submissionId: "s1", companyId: null }).success).toBe(true);
    expect(linkResponseSchema.safeParse({ submissionId: "s1", contactId: "k1" }).success).toBe(true);
  });

  it("refuses a request that names neither a company nor a contact", () => {
    expect(linkResponseSchema.safeParse({ submissionId: "s1" }).success).toBe(false);
  });

  it("refuses an empty id instead of reading it as a removal", () => {
    expect(linkResponseSchema.safeParse({ submissionId: "s1", companyId: "" }).success).toBe(false);
  });
});
