import "@/styles/index.css";
import type { ReactNode } from "react";

// Frame for client pages (signing, forms, document requests) and certificate checks.
export default function PublicLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="auth" id="main">
      {children}
      <p className="auth-foot">Oakportal · Oaktree Solutions</p>
    </main>
  );
}
