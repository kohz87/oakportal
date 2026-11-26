import { NRIC_SHAPE } from "./nric-pattern";

export function hasNricShape(text: string): boolean {
  return NRIC_SHAPE.test(text);
}
