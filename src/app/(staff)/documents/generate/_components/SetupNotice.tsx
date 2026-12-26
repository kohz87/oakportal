import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";

export interface SetupNoticeProps {
  children: ReactNode;
  action: string;
  onAction: () => void;
  /** Another thing to do about it, first. */
  first?: { action: string; onAction: () => void } | null;
  /** Urgent ones are read out at once. */
  alert?: boolean;
}

// Something about the documents that changed without the person's doing, or stands in the way, with what to do about it.
export function SetupNotice({ children, action, onAction, first, alert }: SetupNoticeProps) {
  return (
    <div className="li boxed billing-banner" role={alert ? "alert" : "status"}>
      <span className="a">
        <span>{children}</span>
      </span>
      {/* In a box of its own the button goes under the words on a phone, so that they are not cut. */}
      <span className="acts">
        {first ? (
          <Button size="sm" onClick={first.onAction}>
            {first.action}
          </Button>
        ) : null}
        <Button size="sm" onClick={onAction}>
          {action}
        </Button>
      </span>
    </div>
  );
}
