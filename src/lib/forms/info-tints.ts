// The background tints a builder info block can take. Oakcloud stores a hex colour in infoBackgroundColor, so each tint is
// written as its light-theme token value; tintOfColour maps any of these back to its own id. These hex literals live only here.
export const INFO_TINTS: readonly { id: "blue" | "green" | "amber" | "red" | "violet" | "grey"; label: string; hex: string }[] = [
  { id: "blue", label: "Blue", hex: "#E8EFFE" },
  { id: "green", label: "Green", hex: "#DCFCE7" },
  { id: "amber", label: "Amber", hex: "#FEF3C7" },
  { id: "red", label: "Red", hex: "#FDE8E4" },
  { id: "violet", label: "Violet", hex: "#EDE9FE" },
  { id: "grey", label: "Grey", hex: "#F1F1F3" },
];
