import { NRIC_MASK, NRIC_SHAPE } from "./nric-pattern";

export function maskNricShapes(text: string): string {
  return text.replace(new RegExp(NRIC_SHAPE.source, "gi"), NRIC_MASK);
}
