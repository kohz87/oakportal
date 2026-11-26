// Dynamic segments such as [id] are visited with the sample id "sample".
export function concretePath(path) {
  return path.replace(/\[[^\]]+\]/g, "sample");
}
