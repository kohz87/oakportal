import type { ReactNode } from "react";

// Frame for client pages (signing, forms, document requests) and certificate checks. Each page renders its own
// PublicFooter, because only the page knows which workspace it belongs to.
export default function PublicLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="auth" id="main">
      {children}
    </main>
  );
}
