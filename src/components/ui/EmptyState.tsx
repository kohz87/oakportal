import type { ReactNode } from "react";
import { Icon } from "./Icon";
import { emptyLine } from "./empty-line";

export interface EmptyStateProps {
  title: string;
  description?: string;
  /** Inside a table: the mockup's icon, bold title and hint. Everywhere else it is one muted line. */
  table?: boolean;
  /** A button under the text, such as Clear for an empty search. */
  action?: ReactNode;
}

export function EmptyState({ title, description, table = false, action }: EmptyStateProps) {
  if (table) {
    return (
      <div className="empty">
        <Icon name="inbox" size={22} />
        <b>{title}</b>
        {description ? <span>{description}</span> : null}
        {action}
      </div>
    );
  }
  return (
    <div className="empty">
      {emptyLine(title, description)}
      {action}
    </div>
  );
}
