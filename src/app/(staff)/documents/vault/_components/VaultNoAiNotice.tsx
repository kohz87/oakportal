import Link from "next/link";
import { AI_NEEDS_DEFAULT_TEXT } from "@/lib/ai/ai-needs-default-text";

export type NoAiPlace = "list" | "document" | "upload";

const WORDS: Record<NoAiPlace, string> = {
  list: "Documents are not read automatically. You can still upload, file and find them by name, and check each one yourself.",
  document: "Nothing was read from this file, so no details were filled in. Check it in the viewer, then enter the details yourself or file it without reading.",
  upload: "Files are stored as they are and are not read. You can still choose the client and category, and enter details by hand later.",
};

// One plain line, shown where the vault would otherwise talk about AI: no AI connector is in use, so nothing is read.
export function VaultNoAiNotice({ place, needsDefault = false }: { place: NoAiPlace; needsDefault?: boolean }) {
  if (needsDefault) {
    return (
      <p className="notice" role="status">
        <span>
          <b>{AI_NEEDS_DEFAULT_TEXT}</b> {WORDS[place]} An admin can open the one to use in <Link href="/setup/connectors">Setup › Connectors</Link> and choose Make default.
        </span>
      </p>
    );
  }
  return (
    <p className="notice" role="status">
      <span>
        <b>No AI connector is set up.</b> {WORDS[place]} An admin can add one in <Link href="/setup/connectors">Setup › Connectors</Link>.
      </span>
    </p>
  );
}
