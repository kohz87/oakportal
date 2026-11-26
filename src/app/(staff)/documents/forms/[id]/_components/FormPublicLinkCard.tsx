import { Card } from "@/components/ui";
import { CopyLinkButton } from "../../_components/CopyLinkButton";

export interface FormPublicLinkCardProps {
  path: string;
  url: string;
}

// The public link of the form. Anyone with it can fill the form in once it is published.
export function FormPublicLinkCard({ path, url }: FormPublicLinkCardProps) {
  return (
    <Card title="Public link" subtitle="Anyone with the link can fill it in">
      <div className="filter" style={{ maxWidth: "none", flex: "0 0 auto" }}>
        <span className="mono" style={{ fontSize: 13, color: "var(--ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {path}
        </span>
      </div>
      <div className="acts">
        <CopyLinkButton url={url} size="sm" />
      </div>
    </Card>
  );
}
