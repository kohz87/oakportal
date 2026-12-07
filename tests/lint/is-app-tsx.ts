// A .tsx file that is not a test.
export function isAppTsx(path: string): boolean {
  return path.endsWith(".tsx") && !/\.test\.tsx$/.test(path);
}
