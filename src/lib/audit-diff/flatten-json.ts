import type { FlatLeaf } from "./types";
import { isSecretKey } from "./is-secret-key";
import { isPlainObject } from "./is-plain-object";

// Flattens a JSON value into path -> leaf. Objects use ".key", arrays use "[index]". The value under a secret key is
// stored as one leaf marked secret, so it is compared but never shown.
export function flattenJson(value: unknown, path = "", out = new Map<string, FlatLeaf>()): Map<string, FlatLeaf> {
  if (Array.isArray(value) && value.length > 0) {
    value.forEach((child, index) => flattenJson(child, path + "[" + index + "]", out));
    return out;
  }
  if (isPlainObject(value) && Object.keys(value).length > 0) {
    for (const [key, child] of Object.entries(value)) {
      const childPath = path === "" ? key : path + "." + key;
      if (isSecretKey(key)) out.set(childPath, { value: child, secret: true });
      else flattenJson(child, childPath, out);
    }
    return out;
  }
  out.set(path, { value, secret: false });
  return out;
}
