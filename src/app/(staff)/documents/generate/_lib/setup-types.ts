import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { OpenedSetup } from "@/server/generation/setup/open-setup-documents";

// One document as the page holds it. made: as it comes from the answers; live: with what somebody wrote in it. lost: its wording was written in another text
// than the template has now, so the two could not be brought together.
export type OpenedDocument = { templateId: string; word: boolean; made: LiveDocument; live: LiveDocument; record: Record<string, string>; held: string[]; asks: string[]; lost: boolean };

// A company whose documents were read. stamp: the answers they were made from (setupInput as text).
export type OpenedCompany = Pick<OpenedSetup, "specs" | "source" | "lists" | "versions" | "problems"> & { stamp: string; documents: OpenedDocument[] };
