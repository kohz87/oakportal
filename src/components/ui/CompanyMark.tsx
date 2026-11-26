import { cx } from "./cx";
import { companyColours } from "./companyPalette";
import { initials } from "./initials";

export interface CompanyMarkProps {
  /** Stable id, used to pick the colour. */
  id: string;
  name: string;
  className?: string;
}

export function CompanyMark({ id, name, className }: CompanyMarkProps) {
  return (
    <div
      className={cx("avatar", "company-mark", className)}
      role="img"
      aria-label={name}
      style={companyColours(id)}
    >
      {initials(name)}
    </div>
  );
}
