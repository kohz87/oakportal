import { KeyValue } from "@/components/ui";
import { codeLabel } from "@/lib/labels/code-label";
import { formatDate } from "@/lib/time/format";

export interface VaultFactsProps {
  documentType: string;
  pageCount: number | null;
  uploadedByName: string | null;
  createdAt: Date;
  sizeBytes: number | null;
}

// The facts about the file, read-only: shown at the top of the File details dialog.
export function VaultFacts(props: VaultFactsProps) {
  const size = props.sizeBytes === null ? "—" : Math.max(1, Math.round(props.sizeBytes / 1024)) + " KB";
  return (
    <KeyValue
      pairs={[
        ["File type", codeLabel(props.documentType)],
        ["Pages", props.pageCount === null ? "—" : String(props.pageCount)],
        ["Size", size],
        ["Uploaded", formatDate(props.createdAt) + " · " + (props.uploadedByName ?? "Client")],
      ]}
    />
  );
}
