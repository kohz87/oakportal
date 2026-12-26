import { Button, Pill } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";

export interface BlankStepperProps {
  blanks: number;
  /** What else the document needs, in words: somebody to choose, a resolution without words. */
  needs?: readonly string[];
  /** Something else keeps it from being complete, which is said above. */
  stopped?: boolean;
  /** The details of people that are empty and print nothing, in words; empty when there are none. They stop nothing. */
  leftBlank: string;
  /** References to a section that is off. */
  deadRefs: number;
  /** Other documents beside this one still have blanks, so Next blank goes on to them. */
  more?: boolean;
  /** The text is on the page and can be typed in. */
  typed?: boolean;
  onNext: () => void;
  /** Goes to the questions, which stand under the page on a phone. */
  onQuestions?: () => void;
}

// The line above the text: how many blanks are left, what else is needed, and a way to walk through them, what is left blank and prints nothing, and what the colours mean.
export function BlankStepper({ blanks, needs = [], stopped = false, leftBlank, deadRefs, more = false, typed = true, onNext, onQuestions }: BlankStepperProps) {
  const isOpen = stopped || needs.length > 0 || deadRefs > 0;
  return (
    <div className="live-strip">
      <span role="status">
        <Pill tone={blanks > 0 || isOpen ? "orange" : "green"}>{blanks > 0 ? countNoun(blanks, "blank") : isOpen ? "Not complete" : "No blanks"}</Pill>
      </span>
      {blanks > 0 || more ? (
        <Button size="sm" onClick={onNext}>
          Next blank
        </Button>
      ) : null}
      {onQuestions ? (
        <button type="button" className="live-link live-jump" onClick={onQuestions}>
          Go to the questions
        </button>
      ) : null}
      {needs.length > 0 ? <span className="live-warn">{"Still needed: " + needs[0] + (needs.length > 1 ? " And " + (needs.length - 1) + " more." : "")}</span> : null}
      {leftBlank ? <span>{"Left blank: " + leftBlank}</span> : null}
      {deadRefs > 0 ? <span className="live-warn">{countNoun(deadRefs, "reference") + " to a section that is off"}</span> : null}
      <span className="live-strip-end">{"Orange: to fill in. Green: filled in." + (typed ? " Violet line: your wording." : "")}</span>
    </div>
  );
}
