import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ThemeScript } from "@/components/shell/ThemeScript";
import { fontVariables } from "./fonts";
import "@/styles/index.css";

export const metadata: Metadata = {
  title: "Oakportal",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>{children}</body>
    </html>
  );
}
