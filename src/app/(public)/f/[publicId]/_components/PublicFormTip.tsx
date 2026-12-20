import { InfoTip } from "@/components/ui";
import type { FieldTooltip } from "@/server/forms/public/public-form-view";

export interface PublicFormTipProps {
  id: string;
  label: string;
  tip: FieldTooltip;
}

// The help text of a question as a tooltip. Hover mode uses the shared InfoTip; click mode is a details element, so it works
// with script off. The tint is a token name only; a stored colour is never printed. The content is sanitised on the server.
export function PublicFormTip({ id, label, tip }: PublicFormTipProps) {
  const body =
    tip.content.kind === "text" ? (
      <span className="pub-plain">{tip.content.text}</span>
    ) : (
      <span className="pub-rich" dangerouslySetInnerHTML={{ __html: tip.content.html }} />
    );
  if (tip.mode === "click") {
    return (
      <details className={"pub-more pub-tint-" + tip.tint}>
        <summary>More information</summary>
        <div id={id + "-help"} className="pub-rich">
          {body}
        </div>
      </details>
    );
  }
  return (
    <InfoTip label={"More about " + label} id={id + "-help"}>
      {body}
    </InfoTip>
  );
}
