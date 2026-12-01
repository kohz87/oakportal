"use client";

import { createContext } from "react";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  /** A button on the toast (for example Undo). The toast stays a little longer so there is time to use it. */
  action?: ToastAction;
  /** A new toast with the same key replaces the older one, so an old Undo cannot be used after a newer change. */
  key?: string;
}

export interface ToastApi {
  toast: (message: string, options?: ToastOptions) => void;
}

export const ToastContext = createContext<ToastApi | null>(null);
