import type { ReactNode } from "react";

export interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
}

// The mockup's empty state: a single muted line.
export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="empty">
      {title}
      {description ? <> {description}</> : null}
    </div>
  );
}
