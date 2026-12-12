"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { OverlayPortal } from "@/components/ui/OverlayPortal";
import { useMenuFocus } from "@/components/ui/useMenuFocus";
import { layerPosition } from "../_lib/layer-position";
import {
  layerState,
  type LayerEvent,
  type LayerState,
} from "../_lib/layer-state";

export interface AnchoredLayerProps {
  /** Names the layer for screen readers. */
  label: string;
  /** The button's accessible name. */
  buttonLabel: string;
  buttonClassName: string;
  /** Hover text for a button whose face is shorter than its meaning. */
  buttonTitle?: string;
  button: ReactNode;
  /** Also open on hover and on keyboard focus; a click pins it open. */
  hover?: boolean;
  /** Moves focus to the first item when the layer opens. */
  takesFocus?: boolean;
  children: ReactNode;
}

const CLOSED: LayerState = {
  pinned: false,
  hover: false,
  focus: false,
  dismissed: false,
};
const OFF_SCREEN = { top: -9999, left: -9999 };
const LEAVE_DELAY_MS = 150;

// A button that opens a small layer beside it, drawn in the page body so the table cannot clip it. It closes on Escape, an outside
// click, its button scrolling out of view, and Tab past its last item; focus goes back to the button. Shared by the signature progress and documents.
export function AnchoredLayer({
  label,
  buttonLabel,
  buttonClassName,
  buttonTitle,
  button,
  hover = false,
  takesFocus = false,
  children,
}: AnchoredLayerProps) {
  const id = useId();
  const [state, setState] = useState<LayerState>(CLOSED);
  const [position, setPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const leaveTimer = useRef<number | undefined>(undefined);
  const open = !state.dismissed && (state.pinned || state.hover || state.focus);
  const dispatch = useCallback(
    (event: LayerEvent) => setState((previous) => layerState(previous, event)),
    [],
  );

  useMenuFocus(takesFocus && open, layerRef);

  // Puts the layer beside the button, inside the view.
  const place = useCallback(() => {
    const button = buttonRef.current;
    const layer = layerRef.current;
    if (!button || !layer) return;
    const rect = button.getBoundingClientRect();
    // The page's own width: the window's also counts the strip kept for the scrollbar, and a layer there is cut off.
    const width = document.documentElement.getBoundingClientRect().width;
    setPosition(
      layerPosition(
        { top: rect.top, bottom: rect.bottom, left: rect.left },
        { width: layer.offsetWidth, height: layer.offsetHeight },
        { width, height: window.innerHeight },
      ),
    );
  }, []);

  useLayoutEffect(() => {
    if (open) place();
    else setPosition(null);
  }, [open, place]);

  // Text or a font arriving later can widen the layer after it was placed: place it again.
  useEffect(() => {
    const layer = layerRef.current;
    if (!open || !layer || typeof ResizeObserver === "undefined") return;
    const sizes = new ResizeObserver(place);
    sizes.observe(layer);
    return () => sizes.disconnect();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target instanceof Node ? event.target : null;
      if (
        target &&
        (buttonRef.current?.contains(target) ||
          layerRef.current?.contains(target))
      )
        return;
      const active = document.activeElement;
      const held = Boolean(
        buttonRef.current?.contains(active) || layerRef.current?.contains(active),
      );
      dispatch("dismiss");
      // The click moves the focus after this handler: when it lands nowhere, the button gets it back.
      if (held)
        window.setTimeout(() => {
          if (document.activeElement === document.body)
            buttonRef.current?.focus();
        }, 0);
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      dispatch("dismiss");
      buttonRef.current?.focus();
    };
    // A scroll or resize moves the layer with its button (tabbing to the button can itself scroll the page); it closes only when
    // the button has left the view.
    const follow = (event: Event) => {
      if (
        event.target instanceof Node &&
        layerRef.current?.contains(event.target)
      )
        return;
      const rect = buttonRef.current?.getBoundingClientRect();
      if (
        !rect ||
        rect.bottom < 0 ||
        rect.top > window.innerHeight ||
        rect.right < 0 ||
        rect.left > window.innerWidth
      )
        dispatch("dismiss");
      else place();
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("scroll", follow, true);
    window.addEventListener("resize", follow);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("scroll", follow, true);
      window.removeEventListener("resize", follow);
    };
  }, [open, dispatch, place]);

  useEffect(() => () => window.clearTimeout(leaveTimer.current), []);

  // Tab past the first or last item leaves the layer, so it closes and focus returns to the button.
  function onLayerKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return;
    const items = Array.from(
      layerRef.current?.querySelectorAll<HTMLElement>(
        "a[href], button:not([disabled])",
      ) ?? [],
    );
    const first = items[0];
    const last = items[items.length - 1];
    const leavingStart =
      event.shiftKey &&
      (document.activeElement === first ||
        document.activeElement === layerRef.current);
    const leavingEnd = !event.shiftKey && document.activeElement === last;
    if (!first || leavingStart || leavingEnd) {
      event.preventDefault();
      dispatch("dismiss");
      buttonRef.current?.focus();
    }
  }

  // Hover and focus only count for a layer that opens on hover. The layer is in a portal, but React events still reach this span.
  const hoverHandlers = hover
    ? {
        onMouseEnter: () => {
          window.clearTimeout(leaveTimer.current);
          dispatch("enter");
        },
        onMouseLeave: () => {
          leaveTimer.current = window.setTimeout(
            () => dispatch("leave"),
            LEAVE_DELAY_MS,
          );
        },
        onFocus: () => dispatch("focus"),
        onBlur: (event: FocusEvent<HTMLSpanElement>) => {
          const next = event.relatedTarget;
          if (
            next instanceof Node &&
            (buttonRef.current?.contains(next) ||
              layerRef.current?.contains(next))
          )
            return;
          dispatch("blur");
        },
      }
    : {};

  return (
    <span className="esg-tip" ref={wrapRef} {...hoverHandlers}>
      <button
        ref={buttonRef}
        type="button"
        className={buttonClassName}
        title={buttonTitle}
        aria-label={buttonLabel}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-describedby={hover && open ? id : undefined}
        onClick={(event) => {
          // A click on the button must not reach the row link under it.
          event.stopPropagation();
          dispatch("click");
        }}
      >
        {button}
      </button>
      {open ? (
        <OverlayPortal>
          <div
            id={id}
            ref={layerRef}
            className="esg-layer"
            role="group"
            aria-label={label}
            style={position ?? OFF_SCREEN}
            onKeyDown={onLayerKeyDown}
          >
            {children}
          </div>
        </OverlayPortal>
      ) : null}
    </span>
  );
}
