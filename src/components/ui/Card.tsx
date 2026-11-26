import type { ReactNode } from "react";
import { cx } from "./cx";

export interface CardProps {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  flush?: boolean;
  className?: string;
  children?: ReactNode;
}

export function Card({ title, subtitle, actions, flush = false, className, children }: CardProps) {
  return (
    <section className={cx("card", flush && "flush", className)}>
      <div className="card-h">
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <h2>{title}</h2>
          {subtitle ? <span className="s">{subtitle}</span> : null}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}
