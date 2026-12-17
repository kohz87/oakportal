import type { Party } from "./party-types";

// Answers saved before people were picked by key are keyed by name. A name that matches exactly one party moves to that party's key,
// and "@include" = "yes" makes that person picked. A name matching no party, or two, is dropped. Keys that already hold a colon are kept.
export function legacyAnswersToPicks(
  answers: Record<string, Record<string, string>>,
  parties: readonly Party[],
): { picks: string[]; answers: Record<string, Record<string, string>> } {
  const picks: string[] = [];
  const moved: Record<string, Record<string, string>> = {};
  for (const [name, values] of Object.entries(answers)) {
    const { ["@include"]: include, ...rest } = values;
    let key: string | null = null;
    if (name.includes(":")) {
      key = name;
    } else {
      const matches = parties.filter((party) => party.name.trim().toLowerCase() === name.trim().toLowerCase());
      key = matches.length === 1 && matches[0] ? matches[0].key : null;
    }
    if (!key) continue;
    moved[key] = rest;
    if (include === "yes" && !picks.includes(key)) picks.push(key);
  }
  return { picks, answers: moved };
}
