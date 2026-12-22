import { describe, expect, it } from "vitest";
import { isAllowedEntityType } from "@/server/acra/sync/is-allowed-entity-type";
import { isDeadEntityStatus } from "@/server/acra/sync/is-dead-entity-status";
import { ALLOWED_ENTITY_TYPES, DEAD_STATUS_WORDS } from "./name-check-rules";
import { REGISTER_RULE_SQL } from "./register-rule-sql";

describe("REGISTER_RULE_SQL", () => {
  it("keeps the same entity types as the sync rule (the list the query uses is the list the rule uses)", () => {
    for (const type of ALLOWED_ENTITY_TYPES) expect(isAllowedEntityType(type)).toBe(true);
    for (const type of ["Limited Liability Partnership", "Sole Proprietorship", "Local Branch", "Public Company", ""]) {
      expect(isAllowedEntityType(type)).toBe(false);
    }
  });

  it("names the same dead statuses as the sync rule", () => {
    for (const word of DEAD_STATUS_WORDS) expect(isDeadEntityStatus(word.toUpperCase())).toBe(true);
    expect(isDeadEntityStatus("Live Company")).toBe(false);
  });

  it("excludes other types, empty and 'na' statuses, and each dead status word, in the query itself", () => {
    expect(REGISTER_RULE_SQL.values).toEqual([[...ALLOWED_ENTITY_TYPES], DEAD_STATUS_WORDS.join("|")]);
    const text = REGISTER_RULE_SQL.strings.join("?");
    expect(text).toContain(`btrim("entityStatus") <> ''`);
    expect(text).toContain(`<> 'na'`);
    expect(text).toContain("!~");
  });
});
