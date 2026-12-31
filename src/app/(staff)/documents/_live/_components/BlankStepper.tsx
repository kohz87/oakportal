import { Button, Pill } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";

export interface BlankStepperProps {
  blanks: number;
  /** What else the document needs, in words: somebody to choose, a resolution without words. */
  needs?: readonly string[];
  /** What is worth a look and stops nothing, in words. */
  toCheck?: readonly string[];
  /** Something else keeps it from being complete, which is said above or at its place. */
  stopped?: boolean;
  /** The details of people that are empty and print nothing, in words; empty when there are none. They stop nothing. */
  leftBlank: string;
  /** References to a section that is off. */
  deadRefs: number;
  /** Another document that still needs something, by name: the way there once this one has no blank left. */
  nextDocument?: { name: string; onGo: () => void } | null;
  onNext: () => void;
}

// How a document stands, in the head of its page: how many blanks are left, what else is needed, and a way to walk through them, or on to the next document, and what is left blank and prints nothing.
export function BlankStepper({ blanks, needs = [], toCheck = [], stopped = false, leftBlank, deadRefs, nextDocument = null, onNext }: BlankStepperProps) {
  const isOpen = stopped || needs.length > 0 || deadRefs > 0;
  return (
    <div className="live-strip">
      <span role="status">
        <Pill tone={blanks > 0 || isOpen || toCheck.length > 0 ? "orange" : "green"}>{blanks > 0 ? blanks + " to fill in" : isOpen ? "Not complete" : toCheck.length > 0 ? toCheck.length + " to check" : "Nothing missing"}</Pill>
      </span>
      {blanks > 0 ? (
        <Button size="sm" onClick={onNext}>
          Next blank
        </Button>
      ) : nextDocument ? (
        <Button size="sm" className="live-next" onClick={nextDocument.onGo}>
          {"Go to " + nextDocument.name}
        </Button>
      ) : null}
      {needs.length > 0 ? <span className="live-warn">{"Still needed: " + needs[0] + (needs.length > 1 ? " And " + (needs.length - 1) + " more." : "")}</span> : null}
      {toCheck.map((line) => <span key={line}>{line}</span>)}
      {leftBlank ? <span>{"Left blank: " + leftBlank}</span> : null}
      {deadRefs > 0 ? <span className="live-warn">{countNoun(deadRefs, "reference") + " to a section that is off"}</span> : null}
    </div>
  );
}
