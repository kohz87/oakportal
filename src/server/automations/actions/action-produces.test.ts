import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AUTOMATION_ACTION_TYPES, AUTOMATION_TRIGGERS } from "../automation-kinds";
import { ACTION_PRODUCES, TRIGGER_SOURCES } from "./action-produces";

// The enum values come from the schema file itself, so a value added there without a row here fails this test.
function enumValues(name: string): string[] {
  const schema = readFileSync(join(process.cwd(), "prisma/schema/automation.prisma"), "utf8");
  const match = new RegExp("enum " + name + " \\{([^}]*)\\}").exec(schema);
  if (!match) throw new Error("enum " + name + " not found");
  return match[1]!.split("\n").map((line) => line.trim()).filter((line) => /^[A-Z_]+$/.test(line));
}

describe("loop guard, static: what an action creates never starts a trigger", () => {
  it("the kind lists match the schema enums exactly", () => {
    expect([...AUTOMATION_TRIGGERS].sort()).toEqual(enumValues("AutomationTrigger").sort());
    expect([...AUTOMATION_ACTION_TYPES].sort()).toEqual(enumValues("AutomationActionType").sort());
    expect(Object.keys(ACTION_PRODUCES).sort()).toEqual(enumValues("AutomationActionType").sort());
    expect(Object.keys(TRIGGER_SOURCES).sort()).toEqual(enumValues("AutomationTrigger").sort());
  });

  it("every action and every trigger source is named, so the check below is not empty", () => {
    for (const action of AUTOMATION_ACTION_TYPES) expect(ACTION_PRODUCES[action].length).toBeGreaterThan(0);
    for (const trigger of AUTOMATION_TRIGGERS) expect(TRIGGER_SOURCES[trigger].length).toBeGreaterThan(0);
  });

  it("ACTION_PRODUCES and TRIGGER_SOURCES are disjoint for every pair of enum values", () => {
    for (const action of AUTOMATION_ACTION_TYPES) {
      for (const trigger of AUTOMATION_TRIGGERS) {
        const overlap = ACTION_PRODUCES[action].filter((kind) => TRIGGER_SOURCES[trigger].includes(kind));
        expect(overlap, action + " x " + trigger).toEqual([]);
      }
    }
  });
});
