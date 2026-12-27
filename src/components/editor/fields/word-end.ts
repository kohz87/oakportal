const MONTH = "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
const GAP = "[ \\u{a0}]";
const DAY = "\\d{1,2}(?:st|nd|rd|th)?";
// What is read as one word though it holds signs or spaces: e-mail and web addresses, dates as they are written out, and amounts, numbers and dates in figures.
const WHOLES = [
  "[\\p{Script=Latin}\\p{N}._%+-]+@[\\p{Script=Latin}\\p{N}-]+(?:\\.[\\p{Script=Latin}\\p{N}-]+)*",
  "(?:https?://|www\\.)[^\\s{}<>*“”\"]*[^\\s{}<>*“”\".,;:!?)]",
  "[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)*\\.[A-Za-z]{2,}(?:/[^\\s{}<>*“”\"]*[^\\s{}<>*“”\".,;:!?)])?",
  DAY + "(?:" + GAP + "of)?" + GAP + MONTH + "(?![\\p{L}\\p{N}])(?:,?" + GAP + "\\d{4})?",
  MONTH + GAP + DAY + "(?![\\p{L}\\p{N}])(?:,?" + GAP + "\\d{4})?",
  "\\d{2,4}年\\d{1,2}月(?:\\d{1,2}日)?",
  "(?:(?:[A-Z]{0,3}\\p{Sc}|SGD|USD|EUR|GBP|MYR|HKD|CNY|RMB|JPY|AUD|IDR|INR|THB)" + GAP + "?)?\\d+(?:[.,:/'’-]\\d+)*%?",
].map((one) => new RegExp("(?<![\\p{Script=Latin}\\p{N}])" + one, "gu"));
const WORDS = new Intl.Segmenter("en", { granularity: "word" });

// Where the word ends that the place at stands in the middle of; at itself when it stands between two words. Words are those of the language, also in Chinese or Thai, which put no spaces between them.
export function wordEnd(text: string, at: number): number {
  const whole = WHOLES.flatMap((one) => [...text.matchAll(one)]).filter(({ index, 0: found }) => at > index && at < index + found.length);
  const word = WORDS.segment(text).containing(at);
  const end = Math.max(at, ...whole.map(({ index, 0: found }) => index + found.length), word?.isWordLike && word.index < at ? word.index + word.segment.length : at);
  return end === at ? at : wordEnd(text, end);
}
