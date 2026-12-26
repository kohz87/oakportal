import { z } from "zod";
import { documentSectionsSchema, type DocumentSections } from "./document-sections-schema";

const STORED = z.object({ arrangement: documentSectionsSchema });

// The order and the added sections a document of a batch was started with (configuration.arrangement), so making it later, or again, gives the same ones. Undefined for one that has its template's.
export function readItemArrangement(configuration: unknown): DocumentSections | undefined {
  return STORED.safeParse(configuration).data?.arrangement;
}
