import type { ReactNode } from "react";

export interface SectionLabelProps {
  children: ReactNode;
  id?: string;
}

// A small uppercase muted heading for a group of rows inside a card (Email delivery, Document filing).
export function SectionLabel({ children, id }: SectionLabelProps) {
  return (
    <h3 className="sec-label" id={id}>
      {children}
    </h3>
  );
}
