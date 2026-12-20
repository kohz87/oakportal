import type { ReactNode } from "react";
import { Icon } from "@/components/ui";

export interface PublicFormStopBlockProps {
  children: ReactNode;
}

// An info block that stops progress: the message, with a note that the person cannot go on while it shows. The server
// refuses Continue and Submit while it is shown; this is the visible part of that rule.
export function PublicFormStopBlock({ children }: PublicFormStopBlockProps) {
  return (
    <div className="pub-stop" role="alert">
      <Icon name="alert" size={20} />
      <div className="pub-stop-body">{children}</div>
      <p className="pub-stop-note">You cannot go on while this message shows.</p>
    </div>
  );
}
