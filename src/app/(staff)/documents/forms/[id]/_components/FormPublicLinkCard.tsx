import { ButtonLink, Card } from "@/components/ui";
import { CopyLinkButton } from "../../_components/CopyLinkButton";

export interface FormPublicLinkCardProps {
  formId: string;
  url: string;
}

// The public link of the form. Anyone with it can fill the form in once it is published.
export function FormPublicLinkCard({ formId, url }: FormPublicLinkCardProps) {
  return (
    <Card title="Public link" subtitle="Anyone with the link can fill it in">
      <div className="filter frm-link">
        <span className="mono frm-link-text">{url.replace(/^https?:\/\//, "")}</span>
      </div>
      <div className="acts">
        <CopyLinkButton url={url} size="sm" />
        <ButtonLink href={"/preview/form/" + formId} size="sm" icon="eye">
          Preview
        </ButtonLink>
      </div>
    </Card>
  );
}
