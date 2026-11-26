// The wizard's order names mapped to the stored enum. GROUPS is stored as MIXED (groups A to D).
export function toStoredSigningOrder(order: "PARALLEL" | "SEQUENTIAL" | "GROUPS"): "PARALLEL" | "SEQUENTIAL" | "MIXED" {
  return order === "GROUPS" ? "MIXED" : order;
}
