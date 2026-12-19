import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ColumnResizeHandle, type ColumnResizeHandleProps } from "./ColumnResizeHandle";

// The handle keeps its drag start in a ref. The node test environment has no DOM and no testing library, so the ref is
// shared here and the handlers of the element the component returns are called directly.
const refBox = vi.hoisted(() => ({ current: null as unknown }));
vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return { ...actual, useRef: () => refBox };
});

beforeEach(() => {
  refBox.current = null;
});

describe("ColumnResizeHandle", () => {
  type Handlers = Record<string, (event: Record<string, unknown>) => void>;

  function makeProps(overrides: Partial<ColumnResizeHandleProps> = {}) {
    const props: ColumnResizeHandleProps = {
      label: "Status",
      now: 120.4,
      min: 64,
      max: 300,
      onStart: vi.fn(),
      onMove: vi.fn(),
      onEnd: vi.fn(),
      onKey: vi.fn(),
      onReset: vi.fn(),
      ...overrides,
    };
    return props;
  }

  // An event with the methods the handle calls; currentTarget carries the pointer-capture methods.
  function makeEvent(extra: Record<string, unknown> = {}) {
    return {
      key: "",
      shiftKey: false,
      button: 0,
      clientX: 0,
      pointerId: 1,
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
      currentTarget: { setPointerCapture: vi.fn(), releasePointerCapture: vi.fn() },
      ...extra,
    };
  }

  function handlersOf(props: ColumnResizeHandleProps): Handlers {
    const element = ColumnResizeHandle(props) as ReactElement<Handlers>;
    return element.props;
  }

  it("is a focusable vertical separator named for its column, with its width in px", () => {
    const html = renderToStaticMarkup(<ColumnResizeHandle {...makeProps()} />);
    expect(html).toContain('class="col-grip"');
    expect(html).toContain('role="separator"');
    expect(html).toContain('aria-orientation="vertical"');
    expect(html).toContain('aria-label="Resize Status column"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('aria-valuenow="120"');
    expect(html).toContain('aria-valuemin="64"');
    expect(html).toContain('aria-valuemax="300"');
  });

  it("moves with the arrow keys, takes Shift as the big step, resets on Home and ignores other keys", () => {
    const props = makeProps();
    const h = handlersOf(props);
    const right = makeEvent({ key: "ArrowRight" });
    h.onKeyDown!(right);
    expect(props.onKey).toHaveBeenLastCalledWith(16);
    expect(right.preventDefault).toHaveBeenCalled();
    expect(right.stopPropagation).toHaveBeenCalled();
    h.onKeyDown!(makeEvent({ key: "ArrowLeft", shiftKey: true }));
    expect(props.onKey).toHaveBeenLastCalledWith(-64);
    h.onKeyDown!(makeEvent({ key: "Home" }));
    expect(props.onReset).toHaveBeenCalledTimes(1);
    const before = vi.mocked(props.onKey).mock.calls.length;
    h.onKeyDown!(makeEvent({ key: "a" }));
    expect(vi.mocked(props.onKey).mock.calls.length).toBe(before);
    expect(props.onReset).toHaveBeenCalledTimes(1);
  });

  it("resets on double-click and never lets a click reach the header", () => {
    const props = makeProps();
    const h = handlersOf(props);
    const dbl = makeEvent();
    h.onDoubleClick!(dbl);
    expect(props.onReset).toHaveBeenCalledTimes(1);
    const click = makeEvent();
    h.onClick!(click);
    expect(click.stopPropagation).toHaveBeenCalled();
    expect(click.preventDefault).toHaveBeenCalled();
    expect(props.onReset).toHaveBeenCalledTimes(1);
    expect(props.onStart).not.toHaveBeenCalled();
  });

  it("follows a pointer drag from its start to the release, once each", () => {
    const props = makeProps();
    const h = handlersOf(props);
    const down = makeEvent({ clientX: 100 });
    h.onPointerDown!(down);
    expect(down.currentTarget.setPointerCapture).toHaveBeenCalledWith(1);
    expect(props.onStart).toHaveBeenCalledTimes(1);
    h.onPointerMove!(makeEvent({ clientX: 130 }));
    expect(props.onMove).toHaveBeenLastCalledWith(30);
    const up = makeEvent({ clientX: 130 });
    h.onPointerUp!(up);
    expect(up.currentTarget.releasePointerCapture).toHaveBeenCalledWith(1);
    expect(props.onEnd).toHaveBeenCalledTimes(1);
  });

  it("ignores a move with no drag in progress and a press with a button other than the primary", () => {
    const props = makeProps();
    const h = handlersOf(props);
    h.onPointerMove!(makeEvent({ clientX: 130 }));
    expect(props.onMove).not.toHaveBeenCalled();
    h.onPointerDown!(makeEvent({ button: 2, clientX: 100 }));
    expect(props.onStart).not.toHaveBeenCalled();
    h.onPointerMove!(makeEvent({ clientX: 130 }));
    expect(props.onMove).not.toHaveBeenCalled();
    h.onPointerUp!(makeEvent());
    expect(props.onEnd).not.toHaveBeenCalled();
  });
});
