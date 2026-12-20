export type PreviewView = "computer" | "phone";

// The preview size from the address: only "phone" gives the phone view; anything else is the computer view.
export function readPreviewView(value: string | string[] | undefined): PreviewView {
  const first = Array.isArray(value) ? value[0] : value;
  return first === "phone" ? "phone" : "computer";
}
