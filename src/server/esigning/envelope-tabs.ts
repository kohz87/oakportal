export const ENVELOPE_TAB_KEYS = ["all", "draft", "attn", "wait", "done", "void"] as const;
export type EnvelopeTabKey = (typeof ENVELOPE_TAB_KEYS)[number];

// The six tabs of the list, each a set of envelope statuses. "all" has no filter.
export const TAB_STATUSES: Record<EnvelopeTabKey, readonly string[] | null> = {
  all: null,
  draft: ["DRAFT"],
  attn: ["DECLINED"],
  wait: ["SENT", "IN_PROGRESS"],
  done: ["COMPLETED"],
  void: ["VOIDED", "EXPIRED"],
};
