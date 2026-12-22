// A {{field}} or {{> clause}} token, a run of spaces, one character of a script written without spaces, a word, or any other character.
const PIECE = /\{\{[^{}]*\}\}|\s+|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]|(?:(?![\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}])[\p{L}\p{M}\p{N}_'’-])+|[^]/gu;

// The pieces a text is compared by. Joined together they are the text again.
export function splitWords(text: string): string[] {
  return text.match(PIECE) ?? [];
}
