import Link from "next/link";

export type NoAiPlace = "list" | "document" | "upload";

const WORDS: Record<NoAiPlace, string> = {
  list: "Documents are not read automatically. You can still upload, file and find them by name, and check each one yourself.",
  document: "Nothing was read from this file, so no details were filled in. Check it in the viewer, then enter the details yourself or file it without reading.",
  upload: "Files are stored as they are and are not read. You can still choose the client and category, and enter details by hand later.",
};

// One plain line, shown where the vault would otherwise talk about AI: no AI connector is set up, so nothing is read.
export function VaultNoAiNotice({ place }: { place: NoAiPlace }) {
  return (
    <p className="notice" role="status">
      <span>
        <b>No AI connector is set up.</b> {WORDS[place]} An admin can add one in <Link href="/setup/connectors">Setup › Connectors</Link>.
      </span>
    </p>
  );
}
