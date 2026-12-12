import { beforeEach, describe, expect, it, vi } from "vitest";
import { useFieldKeys, type FieldKeysInput } from "./use-field-keys";

const effects = vi.hoisted(() => ({ cleanups: [] as (() => void)[] }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useRef: (initial: unknown) => ({ current: initial }),
  useEffect: (effect: () => void | (() => void)) => {
    const cleanup = effect();
    if (cleanup) effects.cleanups.push(cleanup);
  },
}));

// The listeners the hook adds, fed with made-up key events (there is no DOM here).
describe("useFieldKeys", () => {
  class Element {
    isContentEditable = false;
    constructor(
      readonly tagName = "DIV",
      private readonly matches: string[] = [],
    ) {}
    closest(selector: string) {
      return this.matches.some((match) => selector.includes(match)) ? this : null;
    }
  }
  const listeners = new Map<string, (event: unknown) => void>();
  const page = new Element("DIV", [".fpage"]);
  const body = new Element("BODY");
  let input: FieldKeysInput;

  const press = (key: string, extra: Record<string, unknown> = {}) => {
    const event = { key, target: page, preventDefault: vi.fn(), ...extra };
    listeners.get("keydown")!(event);
    return event;
  };

  beforeEach(() => {
    effects.cleanups.splice(0).forEach((cleanup) => cleanup());
    const target = { addEventListener: (type: string, run: (event: unknown) => void) => listeners.set(type, run), removeEventListener: vi.fn() };
    vi.stubGlobal("HTMLElement", Element);
    vi.stubGlobal("document", { ...target, body, documentElement: new Element("HTML") });
    vi.stubGlobal("window", target);
    input = {
      rootRef: { current: { contains: () => true } as unknown as HTMLElement },
      selected: true,
      armed: false,
      fullScreen: false,
      onDelete: vi.fn(),
      onDeselect: vi.fn(),
      onDisarm: vi.fn(),
      onUndo: vi.fn(),
      onRedo: vi.fn(),
      onDuplicate: vi.fn(),
      onNudge: vi.fn(),
      onNudgeEnd: vi.fn(),
    };
    useFieldKeys(input);
  });

  it("deletes, undoes, redoes and duplicates, taking the key from the browser", () => {
    expect(press("Delete").preventDefault).toHaveBeenCalled();
    press("z", { ctrlKey: true });
    press("y", { metaKey: true });
    press("d", { ctrlKey: true });
    expect(input.onDelete).toHaveBeenCalledTimes(1);
    expect(input.onUndo).toHaveBeenCalledTimes(1);
    expect(input.onRedo).toHaveBeenCalledTimes(1);
    expect(input.onDuplicate).toHaveBeenCalledTimes(1);
  });

  it("moves with the arrows and saves once when the key is let go", () => {
    press("ArrowRight");
    press("ArrowRight", { shiftKey: true });
    expect(input.onNudge).toHaveBeenNthCalledWith(1, 0.005, 0);
    expect(input.onNudge).toHaveBeenNthCalledWith(2, 0.02, 0);
    expect(input.onNudgeEnd).not.toHaveBeenCalled();
    listeners.get("keyup")!({ key: "ArrowRight" });
    listeners.get("keyup")!({ key: "ArrowRight" });
    expect(input.onNudgeEnd).toHaveBeenCalledTimes(1);
  });

  it("leaves keys to text boxes, dialogs and whatever already handled them", () => {
    press("Delete", { target: new Element("INPUT") });
    press("Delete", { target: new Element("DIV", ["[role='dialog']"]) });
    press("Delete", { defaultPrevented: true });
    expect(input.onDelete).not.toHaveBeenCalled();
  });

  it("disarms on the first Escape", () => {
    input.armed = true;
    useFieldKeys(input);
    press("Escape");
    expect(input.onDisarm).toHaveBeenCalledTimes(1);
    expect(input.onDeselect).not.toHaveBeenCalled();
  });
});
