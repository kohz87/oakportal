// A file name in the imports folder that may be picked: letters, digits, dash and underscore, then .oakbackup.
const STAGED = /^[A-Za-z0-9_-]{1,100}\.oakbackup$/;

export function isStagedFileName(name: string): boolean {
  return STAGED.test(name);
}
