import { describe, expect, it } from "vitest";
import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import type { MigrationContext } from "../../scripts/migration/migrate/context/types";
import { shapeFormSubmissionRows } from "../../scripts/migration/migrate/rules/shape-form-submission-rows";

// An imported response gets the ID number hash a submit would store, only for the question mapped to contact.idNumber. Made-up data.
process.env.ENCRYPTION_KEY ??= "ef".repeat(32);

const FIELDS = [
  { form_id: "form1", field_key: "nric", options: { mapTo: "contact.idNumber" } },
  { form_id: "form1", field_key: "director_nric", options: null },
  { form_id: "form2", field_key: "nric", options: null },
];
const ctx = { sourceTenantId: "t1", source: { readTable: async () => FIELDS } } as unknown as MigrationContext;

describe("shapeFormSubmissionRows", () => {
  it("hashes the mapped answer into the metadata, keeping what was there", async () => {
    const [row] = await shapeFormSubmissionRows(
      [{ id: "s1", formId: "form1", answers: { nric: "S1234567D", director_nric: "S0000001I" }, metadata: { responseTags: ["zz"] } }],
      ctx,
    );
    expect(row!.metadata).toEqual({ responseTags: ["zz"], idNumberMatch: { fieldKey: "nric", hash: hashIdNumber("S1234567D") } });
  });

  it("leaves a response of a form with no mapped question as it is", async () => {
    const source = { id: "s2", formId: "form2", answers: { nric: "S1234567D" }, metadata: null };
    expect(await shapeFormSubmissionRows([source], ctx)).toEqual([source]);
  });
});
