// A .ts or .tsx file that is not a test (the files the app itself is made of).
export function isAppSource(path: string): boolean {
  return /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path) && !path.endsWith(".d.ts");
}
