import "@/styles/index.css";
import type { ReactNode } from "react";

// Sign-in, forgot, reset and change-password pages. No app shell: only the centred card.
export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <main className="auth" id="main">{children}</main>;
}
