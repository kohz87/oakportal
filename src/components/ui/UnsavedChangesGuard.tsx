"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "./ConfirmDialog";
import { leavingHref } from "./leaving-href";

// Warns before unsaved edits are lost. While dirty is true:
//  - closing or refreshing the tab asks the browser's own question;
//  - a click on any link that leaves the page (Cancel, the menus, tabs, breadcrumbs) asks "Leave without saving?" first.
// The browser's Back button and the top-bar pickers (not links) are not caught. Put it next to the form it watches.
// With dialog={false} only the browser's own question stays (for a page that must not be closed but has nothing to "save").
export function UnsavedChangesGuard({ dirty, dialog = true }: { dirty: boolean; dialog?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const [target, setTarget] = useState<string | null>(null);
  // Set once the person chose Leave: the browser's own prompt then stays out of the way of the move. A new page starts afresh.
  const [left, setLeft] = useState(false);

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
      setTarget(href);
    };
    window.addEventListener("beforeunload", beforeUnload);
    if (dialog) document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, left, dialog]);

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
        if (href) router.push(href);
      }}
    >
      <p>You have changes that are not saved. If you leave now, they are lost.</p>
    </ConfirmDialog>
  );
}
