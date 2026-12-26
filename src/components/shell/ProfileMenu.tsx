"use client";

import Link from "next/link";
import { startTransition, useRef, useState } from "react";
import { clearWizardSessions } from "@/app/(staff)/documents/generate/_lib/clear-wizard-sessions";
import { clearPendingUpload } from "@/app/(staff)/documents/esigning/_lib/clear-pending-upload";
import { BEFORE_LOG_OUT, type BeforeLogOut } from "@/components/ui/before-log-out";
import { MenuPop } from "@/components/ui/MenuPop";
import { initials } from "@/components/ui/initials";
import { clearTrails } from "@/lib/surface/back-trail/clear-trails";
import { clearNotificationMarks } from "./clear-notification-marks";
import { useDismiss } from "./useDismiss";
import { useTheme } from "./use-theme";
import {
  ASSISTANT_HREF,
  CHANGE_PASSWORD_HREF,
  CLIENT_LINK_PREVIEW_HREF,
  SIGNATURE_HREF,
} from "./profile-menu-links";
import type { ShellUser } from "./types";

export interface ProfileMenuProps {
  user: ShellUser;
  /** Server action that ends the session. */
  signOut: () => Promise<void>;
}

export function ProfileMenu({ user, signOut }: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const { theme, toggle } = useTheme();
  useDismiss(ref, open, () => setOpen(false));
  const close = () => setOpen(false);
  const forget = () => {
    clearPendingUpload();
    clearWizardSessions();
    clearNotificationMarks();
    clearTrails();
  };
  // The menu may be closed by then, so this does not go through its form.
  const go = () => {
    forget();
    startTransition(signOut);
  };

  return (
    <span ref={ref} className="rel">
      <button type="button" className="me" aria-label={initials(user.name) + " profile menu"} title="Profile menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {initials(user.name)}
      </button>
      {open ? (
        <MenuPop label="Profile">
          <div className="pop-head">
            <b>{user.name}</b>
            <span>{user.role}</span>
          </div>
          <Link href={SIGNATURE_HREF} onClick={close}>
            Signature specimen
          </Link>
          <Link href={ASSISTANT_HREF} onClick={close}>
            Saved conversations
          </Link>
          <Link href={CLIENT_LINK_PREVIEW_HREF} onClick={close}>
            Preview a client link
          </Link>
          <button
            type="button"
            onClick={() => {
              toggle();
              close();
            }}
          >
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>
          <Link href={CHANGE_PASSWORD_HREF} onClick={close}>
            Change password
          </Link>
          <form
            action={signOut}
            onSubmit={(event) => {
              const asked: BeforeLogOut = new CustomEvent(BEFORE_LOG_OUT, { cancelable: true, detail: { go } });
              if (window.dispatchEvent(asked)) return forget();
              event.preventDefault();
              close();
            }}
          >
            <button type="submit" className="pop-out">
              Log out
            </button>
          </form>
          {user.appVersion ? <div className="pop-ver">Oakportal {user.appVersion}</div> : null}
        </MenuPop>
      ) : null}
    </span>
  );
}
