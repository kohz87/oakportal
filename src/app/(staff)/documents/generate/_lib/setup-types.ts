import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { OpenedSetup, SetupDocument } from "@/server/generation/setup/open-setup-documents";

// One document as the page holds it. made: as it comes from the answers; live: with what somebody wrote in it. lost: its wording was written in another text
// than the template has now, so the two could not be brought together.
export type OpenedDocument = SetupDocument & { made: LiveDocument; lost: boolean };

// A company whose documents were read. stamp: the answers they were made from (setupInput as text).
export type OpenedCompany = Pick<OpenedSetup, "specs" | "source" | "lists" | "everyone" | "versions" | "problems" | "agreements"> & { stamp: string; documents: OpenedDocument[] };
