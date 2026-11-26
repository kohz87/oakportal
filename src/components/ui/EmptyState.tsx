import type { ReactNode } from "react";
import { Icon } from "./Icon";
import type { IconName } from "./icons";

export interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  icon?: IconName;
}

export function EmptyState({ title, description, icon = "inbox" }: EmptyStateProps) {
  return (
    <div className="empty">
      <Icon name={icon} size={22} />
      <b>{title}</b>
      {description ? <span>{description}</span> : null}
    </div>
  );
}
