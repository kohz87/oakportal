interface SubsetLike {
  glyf: Uint8Array[];
  offset: number;
  _addGlyph(gid: number): number;
}

const PATCHED = Symbol.for("oakportal.padSubsetGlyphs");

// Wraps _addGlyph on the given TTFSubset prototype so odd-length glyph records are padded with a zero byte. Idempotent.
export function patchSubsetPrototype(proto: Record<PropertyKey, unknown>): void {
  if (proto[PATCHED]) return;
  const original = proto._addGlyph as SubsetLike["_addGlyph"];
  if (typeof original !== "function") return;
  proto._addGlyph = function (this: SubsetLike, gid: number): number {
    const index = original.call(this, gid);
    const last = this.glyf[this.glyf.length - 1];
    if (last && last.length % 2 === 1) {
      const padded = new (last.constructor as new (n: number) => Uint8Array)(last.length + 1);
      padded.set(last);
      this.glyf[this.glyf.length - 1] = padded;
      this.offset += 1;
    }
    return index;
  };
  proto[PATCHED] = true;
}
