import type { ReactNode } from "react";
import type { PublicFormFrame } from "../_lib/form-page-state";
import { PublicFormBrand } from "./PublicFormBrand";

// The AuthCard brand a form's frame asks for: undefined is the Oakportal mark, null no mark, else the firm's own logo.
export function publicFormBrandOf(frame: PublicFormFrame | undefined, publicId: string): ReactNode {
  if (!frame || frame.logo === "product") return undefined;
  return frame.logo === "none" ? null : <PublicFormBrand publicId={publicId} firmName={frame.firmName} />;
}
