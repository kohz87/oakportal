// A draft's answers plus the preselected choices of the questions its pages have not shown yet. A question a page has shown
// keeps what the person left (even nothing), and a draft that was not made page by page gets no defaults, as before.
export function answersWithUnvisitedDefaults(answers: Record<string, unknown>, defaults: Record<string, unknown>, seenKeys: readonly string[] | null): Record<string, unknown> {
  if (seenKeys === null) return answers;
  const seen = new Set(seenKeys);
  const merged = { ...answers };
  for (const [key, value] of Object.entries(defaults)) if (!seen.has(key) && merged[key] === undefined) merged[key] = value;
  return merged;
}
