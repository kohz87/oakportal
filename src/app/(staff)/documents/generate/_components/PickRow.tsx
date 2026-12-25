import { Button, ClipText } from "@/components/ui";

export interface PickRowProps {
  name: string;
  /** What it is, in small grey beside the name. */
  kind: string;
  /** What needs attention before it can be added; nothing is said when nothing does. */
  attention?: string | null;
  picked: boolean;
  disabled?: boolean;
  onToggle: () => void;
}

// One line of a list to pick from: the name, what it is, and Add, or Added, which takes it out again.
export function PickRow({ name, kind, attention = null, picked, disabled = false, onToggle }: PickRowProps) {
  const word = picked ? "Added" : "Add";
  return (
    <div className="li pick-row">
      <span className="a">
        <span className="pick-line">
          <b>
            <ClipText text={name} />
          </b>
          <span className="pick-kind">{kind}</span>
        </span>
        {attention ? <span className="pick-note">{attention}</span> : null}
      </span>
      <Button size="sm" icon={picked ? "check" : "plus"} disabled={disabled} onClick={onToggle} aria-label={word + " " + name}>
        {word}
      </Button>
    </div>
  );
}
