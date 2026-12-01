"use client";

import { useState, useTransition, type ReactNode } from "react";
import { ConfirmDialog, MoreMenu, useToast } from "@/components/ui";
import { MenuConfirmContext, type MenuConfirmRequest } from "./menu-confirm-context";

export interface ConfirmMenuProps {
  label: string;
  /** Words on the menu button instead of the three dots (for example "Unlink…"). */
  text?: string;
  /** Items that confirm first (they call useMenuConfirm().ask). */
  children?: ReactNode;
}

// A More menu whose Remove and Unlink items ask first. The menu closes when an item is chosen and the confirmation is shown
// here, outside the menu, so it does not disappear with it.
export function ConfirmMenu({ label, text, children }: ConfirmMenuProps) {
  const [request, setRequest] = useState<MenuConfirmRequest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  function confirm() {
    if (!request) return;
    setError(null);
    startTransition(async () => {
      const failure = await request.run();
      if (failure) {
        setError(failure);
        return;
      }
      setRequest(null);
      toast(request.successToast);
    });
  }

  return (
    <>
      <MoreMenu label={label} text={text}>
        {(closeMenu) => (
          <MenuConfirmContext.Provider
            value={{
              ask: (next) => {
                closeMenu();
                setError(null);
                setRequest(next);
              },
            }}
          >
            {children}
          </MenuConfirmContext.Provider>
        )}
      </MoreMenu>
      <ConfirmDialog
        open={request !== null}
        title={request?.title ?? ""}
        confirmLabel={request?.confirmLabel ?? "Confirm"}
        danger
        pending={pending}
        error={error}
        onConfirm={confirm}
        onCancel={() => setRequest(null)}
      >
        {request?.body}
      </ConfirmDialog>
    </>
  );
}
