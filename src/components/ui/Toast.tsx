"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ToastContext, type ToastAction, type ToastApi, type ToastOptions } from "./ToastContext";
import { NOT_HELD, TOAST_ACTION_MS, TOAST_MS, toastHoldStep, type ToastHold } from "./toast-hold";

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
  const holds = useRef(new Map<number, ToastHold>());

  const forget = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer !== undefined) window.clearTimeout(timer);
    timers.current.delete(id);
    holds.current.delete(id);
  }, []);

  const dismiss = useCallback(
    (id: number) => {
      forget(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    },
    [forget],
  );

  // Starts (or restarts) the countdown to take a toast away.
  const countdown = useCallback(
    (id: number, ms: number) => {
      const timer = timers.current.get(id);
      if (timer !== undefined) window.clearTimeout(timer);
      timers.current.set(id, window.setTimeout(() => dismiss(id), ms));
    },
    [dismiss],
  );

  // The pointer or focus reaches (enter) or leaves (leave) a button of an action toast. Only the buttons hold it: the rest of the toast lets clicks through.
  const hold = useCallback(
    (id: number, event: "enter" | "leave") => {
      const step = toastHoldStep(holds.current.get(id) ?? NOT_HELD, event, Date.now());
      holds.current.set(id, step.state);
      if (step.delay !== null) countdown(id, step.delay);
    },
    [countdown],
  );

  const toast = useCallback(
    (message: string, options?: ToastOptions) => {
      nextId.current += 1;
      const id = nextId.current;
      setItems((prev) => {
        const replaced = options?.key ? prev.filter((item) => item.key === options.key) : [];
        for (const item of replaced) forget(item.id);
        return [...prev.filter((item) => !replaced.includes(item)), { id, message, action: options?.action, key: options?.key }];
      });
      countdown(id, options?.action ? TOAST_ACTION_MS : TOAST_MS);
    },
    [countdown, forget],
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
