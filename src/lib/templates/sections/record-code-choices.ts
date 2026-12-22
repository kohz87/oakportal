import { CompanyStatus, EntityType } from "@/generated/prisma/enums";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import type { FieldChoice } from "@/lib/templates/fields/field-spec";

const CODES = { "company.entityType": Object.values(EntityType), "company.status": Object.values(CompanyStatus) };

// The record fields that are stored as a code and printed in words, each with every code it can hold and the words build-snapshot-data.ts
// prints for it. A test finds any such field that is missing here.
export const RECORD_CODE_CHOICES: ReadonlyMap<string, readonly FieldChoice[]> = new Map(
  Object.entries(CODES).map(([key, codes]) => [key, codes.map((value) => ({ value, label: humanizeEnum(value) }))]),
);
