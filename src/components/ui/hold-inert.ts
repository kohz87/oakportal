type InertTarget = Pick<Element, "getAttribute" | "setAttribute" | "removeAttribute">;

// How many open panels hold each element inert, and what its inert attribute was before the first one did.
const HOLDS = new WeakMap<InertTarget, { count: number; original: string | null }>();

// Makes the elements inert and returns a function that lets go. Panels can open on top of each other and close in any
// order, so the elements are counted: they stay inert until the last panel lets go, and then get back the attribute they
// had before the first one. (Restoring a saved copy per panel left the menu and page inert for good when the panel
// opened first closed first, because the later one saved and restored "inert" itself.)
export function holdInert(elements: readonly InertTarget[]): () => void {
  for (const el of elements) {
    const hold = HOLDS.get(el);
    if (hold) hold.count += 1;
    else {
      HOLDS.set(el, { count: 1, original: el.getAttribute("inert") });
      el.setAttribute("inert", "");
    }
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    for (const el of elements) {
      const hold = HOLDS.get(el);
      if (!hold) continue;
      hold.count -= 1;
      if (hold.count > 0) continue;
      HOLDS.delete(el);
      if (hold.original === null) el.removeAttribute("inert");
      else el.setAttribute("inert", hold.original);
    }
  };
}
