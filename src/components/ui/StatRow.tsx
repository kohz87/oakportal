import type { CSSProperties, ReactNode } from "react";

export interface StatRowProps {
  min?: number;
  children: ReactNode;
}

export function StatRow({ min = 200, children }: StatRowProps) {
  const style = { "--min": `${min}px` } as CSSProperties;
  return (
    <section className="grid" style={style}>
      {children}
    </section>
  );
}
