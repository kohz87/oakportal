import type { RefObject } from "react";
import type { ShownStop } from "../_lib/what-stops";
import { useSaidInPage } from "../_lib/use-said-in-page";

export interface WizardStopProps {
  stop: Pick<ShownStop, "text" | "short" | "more" | "here" | "said" | "isTold">;
  /** The page over the bar, which may say it at its place. */
  area: RefObject<HTMLElement | null>;
  /** The way to where it is settled. */
  onGo?: () => void;
}

// What keeps the documents from being made, in the bar beside Generate: the first reason as a whole sentence, which is itself the link to its place, and how many more there are. While the page shows that sentence the
// bar only names the place. A low window and a phone have a few words here, and the sentence in the page (StopLine). An answer to a press just now is read out at once.
export function WizardStop({ stop: { text, short, more, here, said, isTold }, area, onGo }: WizardStopProps) {
  const isSaid = useSaidInPage(area, here && said);
  const whole = isSaid ? here! : text;
  const isOne = more === 0;
  const words = (
    <>
      <span className="gen-long">{isOne ? whole : whole.replace(/\.$/, "")}</span>
      <span className="gen-short">{short.replace(/\.$/, "")}</span>
    </>
  );
  return (
    <div className="gen-stop" role={isTold ? "alert" : "status"}>
      {onGo ? (
        <button type="button" className="live-link" onClick={onGo}>
          {words}
        </button>
      ) : (
        words
      )}
      {isOne ? "" : <span className="gen-more"> and {more} more</span>}
    </div>
  );
}
