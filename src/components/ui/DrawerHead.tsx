"use client";

import { useContext } from "react";
import { DialogCloseButton } from "./DialogCloseButton";
import { DrawerCloseContext } from "./drawer-close-context";

// The one header row of a drawer: the title (two lines at most) and the X. It stays in view while the drawer scrolls, so every drawer
// draws it first, as a direct child. hover is the title's hover text when that says more than the title.
export function DrawerHead({ title, hover = title }: { title: string; hover?: string }) {
  const close = useContext(DrawerCloseContext);
  return (
    <div className="drawer-bar">
      <h2 title={hover}>{title}</h2>
      <DialogCloseButton onClick={close} />
    </div>
  );
}
