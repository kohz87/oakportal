"use client";

import { createContext, type ReactNode } from "react";

export interface MenuConfirmRequest {
  title: string;
  /** What will happen, in plain words. */
  body: ReactNode;
  confirmLabel: string;
  /** Runs after the person confirms; resolves to a failure message, or null when it worked. */
  run: () => Promise<string | null>;
  /** The toast shown when it worked. */
  successToast: string;
}

export interface MenuConfirmApi {
  /** Closes the menu and opens the confirmation (outside the menu, so it survives the menu closing). */
  ask: (request: MenuConfirmRequest) => void;
}

export const MenuConfirmContext = createContext<MenuConfirmApi | null>(null);
