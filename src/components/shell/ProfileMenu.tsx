"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { Icon } from "@/components/ui";
import { initials } from "@/components/ui/initials";
import { useDismiss } from "./useDismiss";
import type { ShellUser } from "./types";

export interface ProfileMenuProps {
  user: ShellUser;
  /** Server action that ends the session. */
  signOut: () => Promise<void>;
}

export function ProfileMenu({ user, signOut }: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const ref = useRef<HTMLSpanElement>(null);
  useDismiss(ref, open, () => setOpen(false));

  return (
    <span ref={ref} style={{ position: "relative" }}>
      <button type="button" className="me" aria-label="Profile menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {initials(user.name)}
      </button>
      {open ? (
        <div className="pop">
          <div>
            <b>{user.name}</b>
            <span>{user.role}</span>
          </div>
          <Link href="/profile/signature" onClick={() => setOpen(false)}>
            Signature specimen
          </Link>
          <Link href="/change-password" onClick={() => setOpen(false)}>
            Change password
          </Link>
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await signOut();
              })
            }
          >
            <Icon name="logout" size={16} />
            Log out
          </button>
        </div>
      ) : null}
    </span>
  );
}
