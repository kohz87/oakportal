"use client";

import { createContext } from "react";

export interface ToastApi {
  toast: (message: string) => void;
}

export const ToastContext = createContext<ToastApi | null>(null);
