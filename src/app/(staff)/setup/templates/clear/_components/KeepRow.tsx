"use client";

import { ClipText, Icon } from "@/components/ui";

export interface KeepRowProps {
  name: string;
  kind: string;
  /** Why it stays, or why it is ticked to begin with. */
  note: string | null;
  /** It stays whatever is ticked. */
  fixed: boolean;
  stays: boolean;
  onToggle: () => void;
}

// One line of what stays: a box, the name, what it is, and why it cannot go.
export function KeepRow({ name, kind, note, fixed, stays, onToggle }: KeepRowProps) {
  return (
    <label className="li keep-row">
      <input type="checkbox" checked={stays} disabled={fixed} onChange={onToggle} />
      <span className="a">
        <span className="pick-line">
          <b>
            <ClipText text={name} />
          </b>
          <span className="pick-kind">{kind}</span>
        </span>
        {note ? (
          <span className="keep-note">
            {fixed ? <Icon name="lock" size={14} /> : null}
            {note}
          </span>
        ) : null}
      </span>
    </label>
  );
}
