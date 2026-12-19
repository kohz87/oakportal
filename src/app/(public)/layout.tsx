import type { Viewport } from "next";
import type { ReactNode } from "react";

// Tells browsers that force dark mode on pages (and the page's own styles) that this page handles both themes itself.
export const viewport: Viewport = { colorScheme: "light dark" };

// Frame for client pages (signing, forms, document requests) and certificate checks. Each page renders its own
// PublicFooter, because only the page knows which workspace it belongs to. The pub-frame class makes the page follow the
// device's light or dark setting (tokens.css), whatever theme the staff toggle stored in this browser.
export default function PublicLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="auth pub-frame" id="main">
      {children}
    </main>
  );
}
