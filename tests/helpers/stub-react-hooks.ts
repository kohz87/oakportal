// Stand-ins for React's state hooks, so a test can call a client component as a plain function, act on the tree it returns and
// call it again to read the new state (no DOM here). Set next to 0 before each call. Effects run on every call.
export function stubReactHooks(original: typeof import("react"), hooks: { slots: unknown[]; next: number; dispatched: unknown[] }) {
  return {
    ...original,
    useState: (initial: unknown) => {
      const index = hooks.next++;
      if (!(index in hooks.slots)) hooks.slots[index] = typeof initial === "function" ? (initial as () => unknown)() : initial;
      const set = (value: unknown) => {
        hooks.slots[index] = typeof value === "function" ? (value as (previous: unknown) => unknown)(hooks.slots[index]) : value;
      };
      return [hooks.slots[index], set];
    },
    useEffect: (effect: () => unknown) => void effect(),
    useRef: (value: unknown = null) => ({ current: value }),
    useActionState: (_action: unknown, initial: unknown) => [initial, (value: unknown) => hooks.dispatched.push(value), false],
    startTransition: (run: () => void) => run(),
  };
}
