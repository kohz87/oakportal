import type { InfoBlock } from "@/server/forms/public/public-form-view";
import { infoBlockClasses } from "./info-block-classes";
import { infoBlockPadding } from "./info-block-padding";

export interface PublicFormInfoLinkProps {
  info: InfoBlock;
  /** The staff preview: says why a link is missing, instead of showing nothing. */
  preview: boolean;
}

// A link block. Only an http or https address reaches here (the reader refuses the rest). It opens in a new tab and says so.
export function PublicFormInfoLink({ info, preview }: PublicFormInfoLinkProps) {
  if (info.url === null) {
    return preview ? <p className="foot-note">Staff note: this link address is missing or is not a web (http or https) address, so the link is not shown.</p> : null;
  }
  return (
    <div className={infoBlockClasses(info)} style={infoBlockPadding(info)}>
      <a href={info.url} target="_blank" rel="noopener noreferrer">
        {info.title ?? info.url}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </div>
  );
}
