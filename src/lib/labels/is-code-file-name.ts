// True for a file name that is only a machine code, such as "39fa0ed3-5b1c-4e0a-9d7e-0c2b1a3f4e5d.pdf": 16 or more
// letters a to f, digits, dashes and underscores, with at least one digit and no spaces. Normal names are never code names.
const CODE_NAME = /^(?=.*\d)[0-9a-f][0-9a-f_-]{15,}$/i;

export function isCodeFileName(fileName: string): boolean {
  const dot = fileName.lastIndexOf(".");
  const base = dot > 0 ? fileName.slice(0, dot) : fileName;
  return CODE_NAME.test(base.trim());
}
