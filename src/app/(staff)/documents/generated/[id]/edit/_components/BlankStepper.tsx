import { Button, Pill } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";

export interface BlankStepperProps {
  blanks: number;
  /** References to a section that is off. */
  deadRefs: number;
  onNext: () => void;
}

// The line above the text: how many blanks are left and a way to walk through them, and how the text works.
export function BlankStepper({ blanks, deadRefs, onNext }: BlankStepperProps) {
  return (
    <div className="live-strip">
      <span role="status">
        <Pill tone={blanks > 0 ? "amber" : "green"}>{blanks > 0 ? countNoun(blanks, "blank") : "No blanks"}</Pill>
      </span>
      {blanks > 0 ? (
        <Button size="sm" onClick={onNext}>
          Next blank
        </Button>
      ) : null}
      {deadRefs > 0 ? <span className="live-warn">{countNoun(deadRefs, "reference") + " to a section that is off"}</span> : null}
      <span className="live-strip-end">Click a marked field to change it. Violet line: your wording.</span>
    </div>
  );
}
