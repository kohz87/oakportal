// The tab that a key moves to in the document tab list: arrows wrap, Home and End go to the ends. Null when the key does nothing.
export function tabKeyTarget(key: string, index: number, count: number): number | null {
  if (count < 2) return null;
  switch (key) {
    case "ArrowRight":
      return (index + 1) % count;
    case "ArrowLeft":
      return (index - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
}
