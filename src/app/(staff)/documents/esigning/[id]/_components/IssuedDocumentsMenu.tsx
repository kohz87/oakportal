"use client";

import { MoreMenu } from "@/components/ui";

export interface IssuedMenuItem {
  id: string;
  label: string;
  title: string;
  href: string;
}

// The "..." menu in the header once the envelope has issued files: every signed copy and certificate, with its version.
export function IssuedDocumentsMenu({ items }: { items: IssuedMenuItem[] }) {
  if (items.length === 0) return null;
  return (
    <MoreMenu label="Issued documents">
      {() =>
        items.map((item) => (
          <a key={item.id} href={item.href} title={item.title}>
            {item.label}
          </a>
        ))
      }
    </MoreMenu>
  );
}
