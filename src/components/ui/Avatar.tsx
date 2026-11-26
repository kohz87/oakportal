import { cx } from "./cx";
import { initials } from "./initials";

export interface AvatarProps {
  name: string;
  className?: string;
}

export function Avatar({ name, className }: AvatarProps) {
  return (
    <div className={cx("avatar", className)} role="img" aria-label={name}>
      {initials(name)}
    </div>
  );
}
