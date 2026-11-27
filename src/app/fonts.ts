import localFont from "next/font/local";

// The fonts are kept in the repo (src/app/fonts, latin subset, SIL Open Font License), so a build never needs
// to reach Google Fonts. Geist and Geist Mono are variable fonts, so one file covers every weight.
export const geist = localFont({
  src: "./fonts/geist-latin.woff2",
  variable: "--font-geist",
  weight: "400 700",
  display: "swap",
});

export const geistMono = localFont({
  src: "./fonts/geist-mono-latin.woff2",
  variable: "--font-geist-mono",
  weight: "400 500",
  display: "swap",
});

export const signature = localFont({
  src: "./fonts/mrs-saint-delafield-latin.woff2",
  variable: "--font-signature",
  weight: "400",
  display: "swap",
});

export const fontVariables = [geist.variable, geistMono.variable, signature.variable].join(" ");
