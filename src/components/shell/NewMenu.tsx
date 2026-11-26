"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/ui";
import { newMenuItems } from "./new-menu-items";
import { useDismiss } from "./useDismiss";

const ITEMS = newMenuItems();

export function NewMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useDismiss(ref, open, () => setOpen(false));

  return (
    <span ref={ref} style={{ position: "relative" }}>
      <Button variant="primary" size="sm" icon="plus" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        New
      </Button>
      {open ? (
        <div className="pop">
          {ITEMS.map((item) => (
            <Link key={item.href + item.label} href={item.href} onClick={() => setOpen(false)}>
              {item.label}
            </Link>
          ))}
        </div>
      ) : null}
    </span>
  );
}
