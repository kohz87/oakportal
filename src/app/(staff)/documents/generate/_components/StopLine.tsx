import type { WizardStopProps } from "./WizardStop";
import { useSaidInPage } from "../_lib/use-said-in-page";

// On a phone and in a low window, whose bar has only a few words: the whole reason why the documents cannot be made, over the document, whichever pane is shown. Gone while the page says it at its place.
export function StopLine({ stop: { text, here, said }, area, onGo }: WizardStopProps) {
  const isSaid = useSaidInPage(area, here && said);
  if (isSaid) return null;
  return (
    <p className="gen-stop gen-line">
      {onGo ? (
        <button type="button" className="live-link" onClick={onGo}>
          {text}
        </button>
      ) : (
        text
      )}
    </p>
  );
}
