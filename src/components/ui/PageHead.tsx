import type { ReactNode } from "react";

export interface PageHeadProps {
  /** Shown only when it is not plain text, that is, when it holds a link (detail pages), as in the mockup. */
  breadcrumb?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}

export function PageHead({ breadcrumb, title, subtitle, actions }: PageHeadProps) {
  return (
    <div className="head">
      <div className="stack">
        {breadcrumb && typeof breadcrumb !== "string" ? <span className="crumb">{breadcrumb}</span> : null}
        <h1>{title}</h1>
        {subtitle ? <span className="sub">{subtitle}</span> : null}
      </div>
      <div className="acts">{actions}</div>
    </div>
  );
}
