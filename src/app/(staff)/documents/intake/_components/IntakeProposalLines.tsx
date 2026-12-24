import Link from "next/link";
import { Fragment } from "react";
import type { ProposalLine } from "@/server/intake/agent-proposal/proposal-line";

export interface IntakeProposalLinesProps {
  lines: readonly ProposalLine[];
  // Set where the rows stand under the field rows of the same item.
  title?: string;
}

// Rows to read, not to decide: a label and its value, with a link where the value is a record the person may open. Values are plain
// text, whoever wrote them.
export function IntakeProposalLines({ lines, title }: IntakeProposalLinesProps) {
  if (lines.length === 0) return null;
  return (
    <div className="list">
      {title ? <h3 className="intake-lines-title">{title}</h3> : null}
      {lines.map((line, index) => (
        <div key={index} className="intake-field intake-line">
          <b className="intake-field-label">{line.label}</b>
          <span className="intake-incoming intake-line-value">
            {line.parts.map((part, at) => (
              <Fragment key={at}>
                {at > 0 ? ", " : ""}
                {part.href ? <Link href={part.href}>{part.text}</Link> : part.text}
              </Fragment>
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}
