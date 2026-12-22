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

// The font documents are printed in (embed-page-font.ts reads the same files), so an editor shows the page as it prints. Fetched only by a
// page that shows a document.
export const gelasio = localFont({
  src: [
    { path: "../../assets/fonts/Gelasio-Regular.ttf", weight: "400", style: "normal" },
    { path: "../../assets/fonts/Gelasio-Bold.ttf", weight: "700", style: "normal" },
    { path: "../../assets/fonts/Gelasio-Italic.ttf", weight: "400", style: "italic" },
    { path: "../../assets/fonts/Gelasio-BoldItalic.ttf", weight: "700", style: "italic" },
  ],
  variable: "--font-gelasio",
  display: "swap",
  preload: false,
});

export const fontVariables = [geist.variable, geistMono.variable, signature.variable, gelasio.variable].join(" ");
