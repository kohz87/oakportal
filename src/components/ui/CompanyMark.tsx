import { cx } from "./cx";
import { companyColour } from "./companyPalette";
import { initials } from "./initials";

export interface CompanyMarkProps {
  /** Stable id, used to pick the colour. */
  id: string;
  name: string;
  className?: string;
}

// A solid-colour tile with white initials (mockup .cmk). 28px; inside a dashboard row (.irow) it is 36px.
export function CompanyMark({ id, name, className }: CompanyMarkProps) {
  return (
    <span className={cx("cmk", "sm", className)} role="img" aria-label={name} style={{ background: companyColour(id) }}>
      {initials(name)}
    </span>
  );
}
