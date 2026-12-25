import type { PageMargins } from "@/lib/templates/template-page-css";

// The page a document prints on: its size, and the margins of a text without its own.
export type Paper = { pageSize: string; margins: PageMargins };
