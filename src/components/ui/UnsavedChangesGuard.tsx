"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BEFORE_LOG_OUT, type BeforeLogOut } from "./before-log-out";
import { catchBack } from "./catch-back";
import { ConfirmDialog } from "./ConfirmDialog";
import { leavingHref } from "./leaving-href";

// Warns before unsaved edits are lost. While dirty is true:
//  - closing or refreshing the tab asks the browser's own question;
//  - a click on any link that leaves the page (Cancel, the menus, tabs, breadcrumbs) asks "Leave without saving?" first;
//  - so does the browser's own Back or Forward, also by a swipe on a phone (catch-back.ts);
//  - so does Log out, also with dialog={false}: a page that saves by itself what is left can't once nobody is signed in.
// The top-bar pickers (not links) are not caught. Put it next to the form it watches.
// With saveFirst, a link to a History page saves instead of asking, and is followed only when that worked (true).
// With dialog={false} only Log out and the browser's own question stay (for a page that must not be closed but has nothing to "save").
// isDirtyNow answers Log out for a page that learns of typed words a moment later than they are typed.
export function UnsavedChangesGuard({ dirty, isDirtyNow, dialog = true, saveFirst }: { dirty: boolean; isDirtyNow?: () => boolean; dialog?: boolean; saveFirst?: () => Promise<boolean> }) {
  const router = useRouter();
  const pathname = usePathname();
  // Where the person was going: an address, so many steps in the browser's history, or out.
  const [target, setTarget] = useState<string | number | { go: () => void } | null>(null);
  // Set once the person chose Leave: the browser's own prompt then stays out of the way of the move. A new page starts afresh.
  const [left, setLeft] = useState(false);

  const save = useRef(saveFirst);
  useEffect(() => {
    save.current = saveFirst;
  });
  const asksNow = useRef<() => boolean>(() => false);
  useEffect(() => {
    asksNow.current = () => !left && (dirty || (isDirtyNow?.() ?? false));
  });
  useEffect(() => {
    const onLogOut = (event: Event) => {
      if (!asksNow.current()) return;
      event.preventDefault();
      setTarget({ go: (event as BeforeLogOut).detail.go });
    };
    window.addEventListener(BEFORE_LOG_OUT, onLogOut);
    return () => window.removeEventListener(BEFORE_LOG_OUT, onLogOut);
  }, []);

  useEffect(() => setLeft(false), [pathname]);

  useEffect(() => {
    if (!dirty || left) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || !(event.target instanceof Element)) return;
      const anchor = event.target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const href = leavingHref(
        { href: anchor.href, target: anchor.target, download: anchor.hasAttribute("download"), button: event.button, modified: event.metaKey || event.ctrlKey || event.shiftKey || event.altKey },
        window.location.href,
      );
      if (!href) return;
      event.preventDefault();
      event.stopPropagation();
      if (!save.current || !new URL(href, window.location.href).pathname.endsWith("/history")) return setTarget(href);
      void save.current().then((saved) => {
        if (saved) router.push(href);
      });
    };
    window.addEventListener("beforeunload", beforeUnload);
    if (dialog) document.addEventListener("click", onClick, true);
    // Pressed more than once: the farthest it was going.
    const release = dialog ? catchBack((steps) => setTarget((known) => (typeof known === "number" && Math.abs(known) > Math.abs(steps) ? known : steps))) : null;
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
      release?.();
    };
  }, [dirty, left, dialog, router]);

  return (
    <ConfirmDialog
      open={target !== null}
      title="Leave without saving?"
      confirmLabel="Leave"
      cancelLabel="Keep editing"
      danger
      onCancel={() => setTarget(null)}
      onConfirm={() => {
        setLeft(true);
        const href = target;
        setTarget(null);
        if (typeof href === "number") window.history.go(href);
        else if (typeof href === "string") router.push(href);
        else href?.go();
      }}
    >
      <p>You have changes that are not saved. If you leave now, they are lost.</p>
    </ConfirmDialog>
  );
}
