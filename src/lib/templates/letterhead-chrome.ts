import { letterheadBand } from "./letterhead-band";

export type LetterheadPrint = {
  headerHtml: string | null;
  footerHtml: string | null;
  headerImageUri: string | null;
  footerImageUri: string | null;
};

export type RunningChrome = {
  header: string;
  footer: string;
};

// The header and footer HTML the PDF renderer repeats on every page. Empty bands are "".
export function letterheadChrome(letterhead: LetterheadPrint): RunningChrome {
  return {
    header: letterheadBand(letterhead.headerHtml, letterhead.headerImageUri),
    footer: letterheadBand(letterhead.footerHtml, letterhead.footerImageUri),
  };
}
