import type { ReactNode } from "react";

export interface PageHeadProps {
  breadcrumb?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}

export function PageHead({ breadcrumb, title, subtitle, actions }: PageHeadProps) {
  return (
    <div className="head">
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {breadcrumb ? <span className="crumb">{breadcrumb}</span> : null}
        <h1>{title}</h1>
        {subtitle ? <span className="sub">{subtitle}</span> : null}
      </div>
      <div className="acts">{actions}</div>
    </div>
  );
}
