import { Icon } from "./Icon";
import { emptyLine } from "./empty-line";

export interface EmptyStateProps {
  title: string;
  description?: string;
  /** Inside a table: the mockup's icon, bold title and hint. Everywhere else it is one muted line. */
  table?: boolean;
}

export function EmptyState({ title, description, table = false }: EmptyStateProps) {
  if (table) {
    return (
      <div className="empty">
        <Icon name="inbox" size={22} />
        <b>{title}</b>
        {description ? <span>{description}</span> : null}
      </div>
    );
  }
  return <div className="empty">{emptyLine(title, description)}</div>;
}
