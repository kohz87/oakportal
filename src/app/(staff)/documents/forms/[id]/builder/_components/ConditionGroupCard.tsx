import { useId, useState, type ReactNode } from "react";
import { Button, Icon, SegmentedControl } from "@/components/ui";

export interface ConditionGroupCardProps {
  groupNumber: number;
  logic: "and" | "or";
  ruleCount: number;
  onLogic: (logic: "and" | "or") => void;
  onRemove: () => void;
  /** The condition rows of the group and its Add condition button. */
  children: ReactNode;
}

// One group of conditions: a header (collapsible, with a plain summary of how many must match), the All or Any choice,
// and the rows. A group is shown open when the editor opens.
export function ConditionGroupCard({ groupNumber, logic, ruleCount, onLogic, onRemove, children }: ConditionGroupCardProps) {
  const [open, setOpen] = useState(true);
  const bodyId = useId();
  const matchWord = logic === "and" ? "All" : "Any";
  const summary = `${matchWord} of ${ruleCount} ${ruleCount === 1 ? "condition" : "conditions"}`;

  return (
    <div className="condition-group">
      <div className="condition-group-head">
        <button type="button" className="condition-group-toggle" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(!open)}>
          <Icon name={open ? "down" : "chevron"} size={14} />
          <span className="condition-group-title">Group {groupNumber}</span>
          <span className="mut">{summary}</span>
        </button>
        <Button size="sm" variant="ghost" aria-label={`Remove group ${groupNumber}`} onClick={onRemove}>
          Remove group
        </Button>
      </div>
      {open ? (
        <div id={bodyId} className="stack">
          <SegmentedControl
            label={`Group ${groupNumber} matches`}
            items={[
              { value: "and", label: "All conditions" },
              { value: "or", label: "Any condition" },
            ]}
            value={logic}
            compact
            onChange={(value) => onLogic(value === "or" ? "or" : "and")}
          />
          {children}
        </div>
      ) : null}
    </div>
  );
}
