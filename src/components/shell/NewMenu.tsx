"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Button, MenuPop } from "@/components/ui";
import type { NewMenuItem } from "./new-menu-items";
import { useDismiss } from "./useDismiss";

// The New button: only what this person may create. With nothing to create it is not drawn.
export function NewMenu({ items }: { items: readonly NewMenuItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useDismiss(ref, open, () => setOpen(false));
  if (items.length === 0) return null;

  return (
    <span ref={ref} className="rel">
      <Button variant="primary" size="sm" icon="plus" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        New
      </Button>
      {open ? (
        <MenuPop label="New">
          {items.map((item) => (
            <Link key={item.href + item.label} href={item.href} onClick={() => setOpen(false)}>
              {item.label}
            </Link>
          ))}
        </MenuPop>
      ) : null}
    </span>
  );
}
