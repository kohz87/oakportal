export function firstLine(err) {
  return String((err && err.message) || err).split("\n")[0];
}
