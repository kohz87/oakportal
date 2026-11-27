import type { ReactNode } from "react";
import { cx } from "./cx";

export interface CardProps {
  /** Anchor id, so a link such as #documents can scroll to the card. */
  id?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  flush?: boolean;
  className?: string;
  children?: ReactNode;
}

export function Card({ id, title, subtitle, actions, flush = false, className, children }: CardProps) {
  return (
    <section id={id} className={cx("card", flush && "flush", className)}>
      <div className="card-h">
        <div className="stack">
          <h2>{title}</h2>
          {subtitle ? <span className="s">{subtitle}</span> : null}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}
