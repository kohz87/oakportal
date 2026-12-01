"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ToastContext, type ToastAction, type ToastApi, type ToastOptions } from "./ToastContext";

const TOAST_MS = 3200;
// A toast with a button (Undo) stays longer.
const TOAST_ACTION_MS = 9000;

interface ToastItem {
  id: number;
  message: string;
  action?: ToastAction;
  key?: string;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Map<number, number>());

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer !== undefined) window.clearTimeout(timer);
    timers.current.delete(id);
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, options?: ToastOptions) => {
      nextId.current += 1;
      const id = nextId.current;
      setItems((prev) => {
        const replaced = options?.key ? prev.filter((item) => item.key === options.key) : [];
        for (const item of replaced) {
          const timer = timers.current.get(item.id);
          if (timer !== undefined) window.clearTimeout(timer);
          timers.current.delete(item.id);
        }
        return [...prev.filter((item) => !replaced.includes(item)), { id, message, action: options?.action, key: options?.key }];
      });
      timers.current.set(id, window.setTimeout(() => dismiss(id), options?.action ? TOAST_ACTION_MS : TOAST_MS));
    },
    [dismiss],
  );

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
            {item.action ? (
              <button
                type="button"
                className="toast-act"
                onClick={() => {
                  dismiss(item.id);
                  item.action?.onClick();
                }}
              >
                {item.action.label}
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
