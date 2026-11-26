// Filter chips for the company audit history, in the mockup's order.
export const AUDIT_KIND_OPTIONS = [
  { value: "all", label: "All" },
  { value: "change", label: "Record changes" },
  { value: "docs", label: "Documents" },
  { value: "sign", label: "Signing" },
  { value: "agent", label: "Agents" },
] as const;
