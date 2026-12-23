const TODAY_WORD = /^t(oday)?$/i;

// "today", or "t" for short, as typed in a date box.
export function isTodayWord(text: string): boolean {
  return TODAY_WORD.test(text.trim());
}
