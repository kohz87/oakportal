import { Pill } from "./Pill";
import { statusLabel } from "./statusLabel";
import { statusTone } from "./statusTone";

export interface StatusPillProps {
  status: string;
  className?: string;
}

export function StatusPill({ status, className }: StatusPillProps) {
  return (
    <Pill tone={statusTone(status)} className={className}>
      {statusLabel(status)}
    </Pill>
  );
}
