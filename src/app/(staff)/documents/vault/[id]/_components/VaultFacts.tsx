import Link from "next/link";
import { KeyValue } from "@/components/ui";
import { formatDate } from "@/lib/time/format";
import { humanizeEnum } from "@/lib/labels/humanize-enum";

export interface VaultFactsProps {
  documentType: string;
  category: string | null;
  subCategory: string | null;
  companyId: string | null;
  companyName: string | null;
  pageCount: number | null;
  uploadedByName: string | null;
  createdAt: Date;
  sizeBytes: number | null;
}

// The facts about the file, read-only. The editable fields sit under them.
export function VaultFacts(props: VaultFactsProps) {
  const size = props.sizeBytes === null ? "—" : Math.max(1, Math.round(props.sizeBytes / 1024)) + " KB";
  return (
    <KeyValue
      pairs={[
        ["File type", props.documentType],
        ["Pages", props.pageCount === null ? "—" : String(props.pageCount)],
        ["Size", size],
        ["Company", props.companyId && props.companyName ? <Link href={"/companies/" + props.companyId}>{props.companyName}</Link> : "No company"],
        ["Category", props.category ? humanizeEnum(props.category) : "Not set"],
        ["Uploaded", formatDate(props.createdAt) + " · " + (props.uploadedByName ?? "Client")],
      ]}
    />
  );
}
