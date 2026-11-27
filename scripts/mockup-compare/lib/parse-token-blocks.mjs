// Reads custom properties from the :root block (base) and from a :root[data-theme=dark] block (dark), when there is one.
export function parseTokenBlocks(css) {
  const base = {};
  const dark = {};
  const re = /(:root(\[data-theme=dark\])?)\s*\{([^}]*)\}/g;
  let m;
  while ((m = re.exec(css)) !== null) {
    const target = m[2] ? dark : base;
    for (const decl of m[3].split(";")) {
      const i = decl.indexOf(":");
      if (i < 0) continue;
      const name = decl.slice(0, i).trim();
      if (name.startsWith("--")) target[name] = decl.slice(i + 1).trim();
    }
  }
  return { base, dark };
}
