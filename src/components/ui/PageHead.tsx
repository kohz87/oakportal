import type { ReactNode } from "react";
import { BackLink } from "./BackLink";
import { nodeText } from "./node-text";

export interface PageHeadProps {
  /** The parent page's address. Every sub-page gives it: it draws the Back button. */
  back?: string;
  /** Shown only when it is not plain text, that is, when it holds a link (detail pages), as in the mockup. */
  breadcrumb?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  /** The client this page is about (company edit and audit pages): Ask Score names it in its "Looking at" line. */
  clientName?: string;
}

// The page heading. A long name is cut to two lines (breadcrumb: one) so it never widens the page; the hover text holds the whole name.
export function PageHead({ back, breadcrumb, title, subtitle, actions, clientName }: PageHeadProps) {
  return (
    <div className="head" data-client-name={clientName}>
      <div className="stack">
        {back ? <BackLink fallback={back} /> : null}
        {breadcrumb && typeof breadcrumb !== "string" ? (
          <span className="crumb" title={nodeText(breadcrumb) || undefined}>
            {breadcrumb}
          </span>
        ) : null}
        <h1 title={nodeText(title) || undefined}>{title}</h1>
        {subtitle ? <span className="sub">{subtitle}</span> : null}
      </div>
      <div className="acts">{actions}</div>
    </div>
  );
}
