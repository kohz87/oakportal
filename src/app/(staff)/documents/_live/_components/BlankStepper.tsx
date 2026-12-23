import { Button, Pill } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";

export interface BlankStepperProps {
  blanks: number;
  /** The details of people that are empty and print nothing, in words; empty when there are none. They stop nothing. */
  leftBlank: string;
  /** References to a section that is off. */
  deadRefs: number;
  /** Other documents beside this one still have blanks, so Next blank goes on to them. */
  more?: boolean;
  /** The text is on the page and can be typed in. */
  typed?: boolean;
  onNext: () => void;
}

// The line above the text: how many blanks are left and a way to walk through them, what is left blank and prints nothing, and what the colours mean.
export function BlankStepper({ blanks, leftBlank, deadRefs, more = false, typed = true, onNext }: BlankStepperProps) {
  return (
    <div className="live-strip">
      <span role="status">
        <Pill tone={blanks > 0 ? "orange" : "green"}>{blanks > 0 ? countNoun(blanks, "blank") : "No blanks"}</Pill>
      </span>
      {blanks > 0 || more ? (
        <Button size="sm" onClick={onNext}>
          Next blank
        </Button>
      ) : null}
      {leftBlank ? <span>{"Left blank: " + leftBlank}</span> : null}
      {deadRefs > 0 ? <span className="live-warn">{countNoun(deadRefs, "reference") + " to a section that is off"}</span> : null}
      <span className="live-strip-end">{"Orange: to fill in. Green: filled in." + (typed ? " Violet line: your wording." : "")}</span>
    </div>
  );
}
