// True when two stored texts differ at most in edge spaces and line-break style. The builder posts text trimmed with plain line
// breaks, so an untouched value compares equal to what was stored and is left exactly as stored. A missing text counts as empty.
export function sameText(posted: string | null | undefined, stored: string | null | undefined): boolean {
  const norm = (text: string | null | undefined) => (text ?? "").replace(/\r\n?/g, "\n").trim();
  return norm(posted) === norm(stored);
}
