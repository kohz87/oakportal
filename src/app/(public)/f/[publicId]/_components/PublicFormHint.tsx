import type { RichContent } from "@/server/forms/public/public-form-view";

export interface PublicFormHintProps {
  id: string;
  content: RichContent;
}

// The subtext of a question, shown under its label. Its id is what the field's aria-describedby points at. The content is
// already sanitised on the server; this component never sanitises and never receives a raw string.
export function PublicFormHint({ id, content }: PublicFormHintProps) {
  return (
    <div id={id} className="foot-note pub-hint">
      {content.kind === "text" ? (
        <p className="pub-plain">{content.text}</p>
      ) : (
        <div className="pub-rich" dangerouslySetInnerHTML={{ __html: content.html }} />
      )}
    </div>
  );
}
