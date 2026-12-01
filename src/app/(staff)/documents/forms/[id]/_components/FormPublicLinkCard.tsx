import { ButtonLink, Card } from "@/components/ui";
import { CopyLinkButton } from "../../_components/CopyLinkButton";

export interface FormPublicLinkCardProps {
  formId: string;
  url: string;
  /** The link only works once the form is published; until then it is not shown or offered for copying. */
  published: boolean;
}

// The public link of the form. Anyone with it can fill the form in once it is published; a draft or archived form has no link to share.
export function FormPublicLinkCard({ formId, url, published }: FormPublicLinkCardProps) {
  return (
    <Card title="Public link" subtitle={published ? "Anyone with the link can fill it in" : "Publish the form to get a link you can share"}>
      {published ? (
        <div className="filter frm-link">
          <span className="mono frm-link-text">{url.replace(/^https?:\/\//, "")}</span>
        </div>
      ) : null}
      <div className="acts">
        {published ? <CopyLinkButton url={url} size="sm" /> : null}
        <ButtonLink href={"/preview/form/" + formId} size="sm" icon="eye">
          Preview
        </ButtonLink>
      </div>
    </Card>
  );
}
