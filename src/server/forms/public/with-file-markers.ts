// The answers with a "kept" marker for every question that has a stored file, so the rules see a question with a file as
// answered (saving a draft and submitting count files the same way).
export function withFileMarkers(answers: Record<string, unknown>, fileKeys: readonly string[]): Record<string, unknown> {
  return { ...answers, ...Object.fromEntries(fileKeys.map((key) => [key, ["kept"]])) };
}
