export interface WizardStopProps {
  /** The whole sentence. */
  text: string;
  /** The same in a few words, for a low window where the bar is one row. */
  short?: string;
  /** How many other things stand in the way. */
  more?: number;
  /** The way to where it is settled. */
  onGo?: () => void;
  /** It answers a press just now, so it is read out at once. */
  alert?: boolean;
}

// What keeps the documents from being made, in the bar beside Generate: the first reason as a whole sentence, which is itself the link to its place, and how many more there are.
export function WizardStop({ text, short = text, more = 0, onGo, alert = false }: WizardStopProps) {
  const isOne = more === 0;
  const said = (
    <>
      <span className="gen-long">{isOne ? text : text.replace(/\.$/, "")}</span>
      <span className="gen-short">{short.replace(/\.$/, "")}</span>
    </>
  );
  return (
    <div className="gen-stop" role={alert ? "alert" : "status"}>
      {onGo ? (
        <button type="button" className="live-link" onClick={onGo}>
          {said}
        </button>
      ) : (
        said
      )}
      {isOne ? "" : " and " + more + " more"}
    </div>
  );
}
