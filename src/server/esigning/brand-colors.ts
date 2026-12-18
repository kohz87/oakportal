// The app's light-theme colour tokens and the firm's brand green, for the certificate PDF and the e-signing mails (which cannot read CSS variables).
export const ESIGN_COLORS = {
  ink: "#18181B",
  muted: "#52525B",
  faint: "#71717A",
  hair: "#ECECEF",
  soft: "#F4F4F6",
  white: "#FFFFFF",
  // The firm brand green, as on Oakcloud's certificate: the certificate band and the completion email.
  oaktree: "#138168",
  amber: "#B45309",
  amberBg: "#FEF3C7",
  red: "#C92E1B",
  redBg: "#FDE8E4",
} as const;
