import { Pill } from "@/components/ui";

// The small marks under the subject of an email read from the shared mailbox: where it came from, and a link that opens it in Outlook
// (a new tab; only an https address is linked, and the mark shows without a link).
export function OutlookMark({ webUrl }: { webUrl: string | null }) {
  return (
    <span>
      <Pill tone="blue">From mailbox</Pill>{" "}
      {webUrl?.startsWith("https://") ? (
        <a href={webUrl} target="_blank" rel="noopener noreferrer">
          Open in Outlook
        </a>
      ) : null}
    </span>
  );
}
