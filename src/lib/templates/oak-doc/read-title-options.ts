import { wordDatePattern } from "./word-date-pattern";

const SEPARATOR = " · ";
const DATE_PATTERN = /^(?:yyyy|yy|MMMM|MMM|MM|M|dddd|ddd|do|dd|d|[\s/.,-])+$/;

export type TitleOptions = { textCase: "upper" | "title" | null; dateFormat: string | null };

// How a field prints, from its Word title: "Full address · UPPERCASE" or "Resolution date · dd/MM/yyyy". Everything after the first
// separator is an option: a case, or a date pattern.
export function readTitleOptions(title: string): TitleOptions {
  const parts = title.trim().split(SEPARATOR).slice(1);
  const options: TitleOptions = { textCase: null, dateFormat: null };
  for (const part of parts) {
    if (part === "UPPERCASE") options.textCase = "upper";
    else if (part === "Title Case") options.textCase = "title";
    else if (DATE_PATTERN.test(wordDatePattern(part)) && /[dMy]/i.test(part)) options.dateFormat = wordDatePattern(part);
  }
  return options;
}
