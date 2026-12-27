import type { RunningChrome } from "@/lib/templates/letterhead-chrome";
import type { PageMargins } from "@/lib/templates/template-page-css";

// The page a document prints on: its size, the margins of a text without its own, and the letterhead on every page, where it has one. oldBands: the letterhead stands where it did on documents from before 23 December 2026 (html-to-pdf.ts).
export type Paper = { pageSize: string; margins: PageMargins; letterhead?: RunningChrome | null; oldBands?: boolean };
