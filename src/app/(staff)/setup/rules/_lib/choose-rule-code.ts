const MAX_CODE = 100;

export type RuleCodeChoice = { code: string } | { conflict: string };

// The code for a new from-scratch rule. A typed code that is a reviewed preset's code or already used is refused (the
// message belongs on the code field). A code made from the name gets _2, _3 ... until it is free, so it never takes a preset's code.
export function chooseRuleCode(input: { typed: string; derived: string; existing: ReadonlySet<string>; presets: ReadonlySet<string> }): RuleCodeChoice {
  const typed = input.typed.trim();
  if (typed) {
    const upper = typed.toUpperCase();
    if (input.presets.has(upper)) return { conflict: "That reference belongs to a reviewed rule. Choose it from Start from, or use another reference." };
    if (input.existing.has(typed) || input.existing.has(upper)) return { conflict: "A deadline rule with this reference already exists. Use another reference." };
    return { code: typed };
  }
  const taken = (code: string) => input.existing.has(code) || input.presets.has(code);
  if (!input.derived || !taken(input.derived)) return { code: input.derived };
  for (let n = 2; n < 1000; n += 1) {
    const suffix = "_" + n;
    const candidate = input.derived.slice(0, MAX_CODE - suffix.length) + suffix;
    if (!taken(candidate)) return { code: candidate };
  }
  return { code: input.derived };
}
