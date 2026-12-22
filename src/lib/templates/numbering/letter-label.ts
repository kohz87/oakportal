// The letters that count a list: 1 is a, 26 is z, 27 is aa. Every number has its own letters.
export function letterLabel(n: number): string {
  let out = "";
  for (let left = n; left > 0; left = Math.floor((left - 1) / 26)) out = String.fromCharCode(97 + ((left - 1) % 26)) + out;
  return out;
}
