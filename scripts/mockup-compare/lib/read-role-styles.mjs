// Reads the computed styles of the first element matching each role's selector. A role with no match reads as null.
export async function readRoleStyles(page, pairs, props) {
  return page.evaluate(
    (input) => {
      const out = {};
      for (const [role, selector] of input.pairs) {
        const el = selector ? document.querySelector(selector) : null;
        if (!el) {
          out[role] = null;
          continue;
        }
        const cs = getComputedStyle(el);
        const row = {};
        for (const prop of input.props) row[prop] = cs.getPropertyValue(prop).trim();
        out[role] = row;
      }
      return out;
    },
    { pairs, props },
  );
}
