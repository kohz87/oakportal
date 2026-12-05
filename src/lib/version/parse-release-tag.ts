// "v1.10.0" as [1, 10, 0]. Anything else is null: no "v" prefix, a missing part, a pre-release suffix such as "-rc.1", or a number too long to be a version.
const RELEASE_TAG = /^v(\d{1,9})\.(\d{1,9})\.(\d{1,9})$/;

export function parseReleaseTag(tag: string): [number, number, number] | null {
  const match = RELEASE_TAG.exec(tag);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}
