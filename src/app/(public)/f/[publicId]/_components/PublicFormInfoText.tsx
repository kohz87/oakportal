import type { InfoBlock } from "@/server/forms/public/public-form-view";
import { infoBlockClasses } from "./info-block-classes";
import { infoBlockPadding } from "./info-block-padding";

export interface PublicFormInfoTextProps {
  info: InfoBlock;
}

// An information block: plain text (line breaks kept) or sanitised html. Padding, tint and the bare style come from the
// block's reader, already validated; padding is numbers only.
export function PublicFormInfoText({ info }: PublicFormInfoTextProps) {
  if (!info.body) return null;
  return (
    <div className={infoBlockClasses(info)} style={infoBlockPadding(info)}>
      {info.body.kind === "text" ? (
        <p className="pub-plain">{info.body.text}</p>
      ) : (
        <div className="pub-rich" dangerouslySetInnerHTML={{ __html: info.body.html }} />
      )}
    </div>
  );
}
