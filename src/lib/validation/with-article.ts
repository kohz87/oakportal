// "a name" or "an owner".
export function withArticle(subject: string): string {
  return (/^[aeiou]/.test(subject) ? "an " : "a ") + subject;
}
