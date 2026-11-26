"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ToastContext, type ToastApi } from "./ToastContext";

const TOAST_MS = 3200;

interface ToastItem {
  id: number;
  message: string;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Map<number, number>());

  const toast = useCallback((message: string) => {
    nextId.current += 1;
    const id = nextId.current;
    setItems((prev) => [...prev, { id, message }]);
    const timer = window.setTimeout(() => {
      timers.current.delete(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, TOAST_MS);
    timers.current.set(id, timer);
  }, []);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((timer) => window.clearTimeout(timer));
      pending.clear();
    };
  }, []);

  const api = useMemo<ToastApi>(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-wrap" id="toasts">
        {items.map((item) => (
          <div key={item.id} className="toast" role="status">
            {item.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
