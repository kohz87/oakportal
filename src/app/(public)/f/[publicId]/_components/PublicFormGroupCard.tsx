import type { ReactNode } from "react";

export interface PublicFormGroupCardProps {
  children: ReactNode;
}

// The card that holds the questions after a heading. Its children are the question rows; CSS hides the card when every
// child is a hidden rule wrapper, so an empty card never shows.
export function PublicFormGroupCard({ children }: PublicFormGroupCardProps) {
  return <div className="pub-card">{children}</div>;
}
