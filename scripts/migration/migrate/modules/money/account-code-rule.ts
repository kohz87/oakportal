import type { FieldRule } from "../../engine/types";

// D-09: the live account keeps its code. A deleted account whose code is in use gets "~del-<n>" and stays deleted.
export function accountCodeRule(): FieldRule {
  return {
    to: "code",
    transform: (value, row, ctx) => {
      const code = String(value);
      if (!row.deletedAt || !ctx.liveAccountCodes.has(code)) return code;
      const n = (ctx.codeCounters.get(code) ?? 0) + 1;
      ctx.codeCounters.set(code, n);
      const suffixed = code + "~del-" + n;
      ctx.liveAccountCodes.add(suffixed);
      return suffixed;
    },
  };
}
