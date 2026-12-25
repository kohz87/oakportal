"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ToastContext, type ToastAction, type ToastApi, type ToastOptions } from "./ToastContext";
import { TOAST_ACTION_MS, TOAST_MS } from "./toast-hold";
import { createToastTimers } from "./toast-timers";
import { useToastLift } from "./use-toast-lift";

interface ToastItem {
  id: number;
  message: string;
  action?: ToastAction;
  key?: string;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);
  const clock = useRef<ReturnType<typeof createToastTimers> | null>(null);
  const dismissRef = useRef<(id: number) => void>(() => undefined);
  const getClock = useCallback(() => (clock.current ??= createToastTimers((id) => dismissRef.current(id))), []);

  const dismiss = useCallback(
    (id: number) => {
      getClock().forget(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    },
    [getClock],
  );
  useEffect(() => {
    dismissRef.current = dismiss;
  }, [dismiss]);

  // The pointer or focus reaches (enter) or leaves (leave) a button of an action toast. Only the buttons hold it: the rest of the toast lets clicks through.
  const hold = useCallback((id: number, event: "enter" | "leave") => getClock().hold(id, event), [getClock]);

  const toast = useCallback(
    (message: string, options?: ToastOptions) => {
      nextId.current += 1;
      const id = nextId.current;
      setItems((prev) => {
        const replaced = options?.key ? prev.filter((item) => item.key === options.key) : [];
        for (const item of replaced) getClock().forget(item.id);
        return [...prev.filter((item) => !replaced.includes(item)), { id, message, action: options?.action, key: options?.key }];
      });
      getClock().start(id, options?.action ? TOAST_ACTION_MS : TOAST_MS);
    },
    [getClock],
  );

  useEffect(() => {
    const current = getClock();
    return () => current.stopAll();
  }, [getClock]);

  const wrap = useRef<HTMLDivElement>(null);
  useToastLift(wrap, items.length > 0);

  const api = useMemo<ToastApi>(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-wrap" id="toasts" ref={wrap}>
        {items.map((item) => {
          const held = (id: number) => ({ onMouseEnter: () => hold(id, "enter"), onFocus: () => hold(id, "enter"), onMouseLeave: () => hold(id, "leave"), onBlur: () => hold(id, "leave") });
          return (
            <div key={item.id} className="toast" role="status">
              {item.message}
              {item.action ? (
                <>
                  <button
                    type="button"
                    className="toast-act"
                    {...held(item.id)}
                    onClick={() => {
                      dismiss(item.id);
                      item.action?.onClick();
                    }}
                  >
                    {item.action.label}
                  </button>
                  <button type="button" className="toast-x" aria-label="Close message" {...held(item.id)} onClick={() => dismiss(item.id)}>
                    ×
                  </button>
                </>
              ) : null}
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
