// State, refs and effects kept in slots between calls, so a component can be called as a function, pressed, and called again.
// Set slots.next to 0 before each call and empty slots.values between tests.
export function mockReactHooks(react: typeof import("react"), slots: { values: unknown[]; next: number }) {
  const slot = (initial: () => unknown) => {
    const index = slots.next++;
    if (!(index in slots.values)) slots.values[index] = initial();
    return index;
  };
  return {
    ...react,
    useState: (initial: unknown) => {
      const index = slot(() => (typeof initial === "function" ? (initial as () => unknown)() : initial));
      const set = (value: unknown) => {
        slots.values[index] = typeof value === "function" ? (value as (previous: unknown) => unknown)(slots.values[index]) : value;
      };
      return [slots.values[index], set];
    },
    useRef: (initial: unknown) => slots.values[slot(() => ({ current: initial }))],
    // Runs again only when something it depends on changed, as React does.
    useEffect: (effect: () => void, deps?: unknown[]) => {
      const last = slots.values[slot(() => ({ deps: null }))] as { deps: unknown[] | null };
      if (deps && last.deps && deps.every((value, index) => Object.is(value, last.deps![index]))) return;
      last.deps = deps ?? null;
      effect();
    },
  };
}
