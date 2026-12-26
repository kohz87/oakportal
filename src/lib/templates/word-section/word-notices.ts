// What Oakcloud put where the wording of a Word file would stand: in the section's own text, and in an agreement's copy of it. Letters only, as noticeLetters leaves them.
export const WORD_NOTICES = ["word-nativepartial.opentheworddocumenttoedititscontent", "thisscopeofworkisawordpartialandappearsintheoakdocversionofthisagreement"];

const UNSEEN = /[\s\u00ad\u200b-\u200d\u2060\ufeff]/g;
// Word writes a hyphen that may not break as a character of its own.
const HYPHEN = /[\u2010\u2011]/g;

// Plain text as it is compared with a notice: without spaces and what nobody sees, in small letters.
export function noticeLetters(text: string): string {
  return text.replace(UNSEEN, "").replace(HYPHEN, "-").toLowerCase();
}
