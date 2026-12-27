import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { OpenedSetup, SetupDocument } from "@/server/generation/setup/open-setup-documents";

// One document as the page holds it. made: as it comes from the answers; live: with what somebody wrote in it. lost: its wording was written in another text
// than the template has now, so the two could not be brought together. unprintable: the sections, by name, that made it so because they hold a place that can't print, beside what somebody wrote. aside: the sections somebody added that cannot be put in now (binned, purged, not theirs to read), each as a document of its own
// with the words it had here: they are kept with the batch, and come back with their section.
export type OpenedDocument = SetupDocument & { made: LiveDocument; lost: boolean; unprintable?: string[]; aside: LiveDocument[] };

// A company whose documents were read. stamp: the answers they were made from (setupInput as text).
export type OpenedCompany = Pick<OpenedSetup, "specs" | "source" | "lists" | "everyone" | "versions" | "problems" | "agreements"> & { stamp: string; documents: OpenedDocument[] };
