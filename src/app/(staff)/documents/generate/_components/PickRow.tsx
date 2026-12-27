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
  /** Shows what it is before it is added. */
  onPreview?: () => void;
}

// One line of a list to pick from: the name, what it is, a look at it, and Add, or Added, which takes it out again.
export function PickRow({ name, kind, attention = null, picked, disabled = false, onToggle, onPreview }: PickRowProps) {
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
      {onPreview ? (
        <Button size="sm" icon="eye" onClick={onPreview} aria-label={"Preview " + name}>
          Preview
        </Button>
      ) : null}
      <Button size="sm" icon={picked ? "check" : "plus"} disabled={disabled} onClick={onToggle} aria-label={word + " " + name}>
        {word}
      </Button>
    </div>
  );
}
