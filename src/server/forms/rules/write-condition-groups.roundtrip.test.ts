// The writer must not change what a rule means. For 300 seeded random rules in the shapes the reader accepts, reading then
// writing then evaluating gives the same answer as evaluating the stored rule, for several answer sets.
import { describe, expect, it } from "vitest";
import { evaluateFieldRule, type RuleTarget } from "./evaluate-field-rule";
import { readConditionGroups } from "./read-condition-groups";
import { writeConditionGroups } from "./write-condition-groups";

const KEYS = ["hasDirectors", "tags", "note", "startDate"];
const VALUES = ["Yes", "No", "Payroll", "Tax", "", "yes"];
const OPERATORS = ["equals", "not_equals", "contains", "is_empty", "not_empty", "is_visible", "is_not_visible"] as const;
const VALUE_OPERATORS: readonly string[] = ["equals", "not_equals", "contains"];
const ANSWER_VALUES: unknown[] = [undefined, "", "Yes", "No", "Payroll", ["Payroll", "Tax"], [], "  ", ["Yes"], "tax"];
const fields: RuleTarget[] = KEYS.map((key) => ({ key, condition: null }));

// A small seeded generator, so every run builds the same 300 rules.
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomLeaf(random: () => number): Record<string, unknown> {
  const pick = <T,>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
  const fieldKey = pick(KEYS);
  if (random() < 0.3) return { fieldKey, equals: pick(VALUES) };
  const operator = pick(OPERATORS);
  return VALUE_OPERATORS.includes(operator) ? { fieldKey, operator, value: pick(VALUES) } : { fieldKey, operator };
}

function randomGroup(random: () => number): Record<string, unknown> {
  const count = 1 + Math.floor(random() * 3);
  const rules = Array.from({ length: count }, () => randomLeaf(random));
  return random() < 0.3 ? { rules } : { logic: random() < 0.5 ? "and" : "or", rules };
}

function randomRule(random: () => number): unknown {
  const shape = random();
  if (shape < 0.25) return randomLeaf(random);
  if (shape < 0.5) return randomGroup(random);
  // An or of groups and leaves (with at least one group child), or an or of leaves only.
  if (shape < 0.75) {
    const children = Array.from({ length: 1 + Math.floor(random() * 3) }, () =>
      random() < 0.5 ? randomLeaf(random) : randomGroup(random),
    );
    if (!children.some((child) => "rules" in child)) children.push(randomGroup(random));
    return { logic: "or", rules: children };
  }
  const leaves = Array.from({ length: 1 + Math.floor(random() * 3) }, () => randomLeaf(random));
  return { logic: "or", rules: leaves };
}

function randomAnswers(random: () => number): Record<string, unknown> {
  const answers: Record<string, unknown> = {};
  for (const key of KEYS) {
    const value = ANSWER_VALUES[Math.floor(random() * ANSWER_VALUES.length)];
    if (value !== undefined) answers[key] = value;
  }
  return answers;
}

describe("writeConditionGroups round trip", () => {
  it.each(Array.from({ length: 300 }, (_, index) => index + 1))("keeps the meaning of seeded rule %i", (seed) => {
    const random = seeded(seed);
    const raw = randomRule(random);
    const model = readConditionGroups(raw);
    expect(model).not.toBeNull();
    const written = writeConditionGroups(model!);
    expect(written).not.toBeNull();
    for (let round = 0; round < 6; round += 1) {
      const answers = randomAnswers(random);
      expect(evaluateFieldRule(written, answers, fields)).toBe(evaluateFieldRule(raw, answers, fields));
    }
  });

  it("writes a stored simple rule back byte for byte", () => {
    const stored = { fieldKey: "hasDirectors", equals: "Yes" };
    const written = writeConditionGroups(readConditionGroups(stored)!);
    expect(JSON.stringify(written)).toBe(JSON.stringify(stored));
  });
});
