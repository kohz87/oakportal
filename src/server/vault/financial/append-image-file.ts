import { PDFDocument } from "pdf-lib";
import { ValidationError } from "@/lib/errors";
import { fitImageToPage } from "./fit-image-to-page";
import type { MergeSourceFile } from "./merge-files-to-pdf";

// Puts one PNG or JPEG on a new A4 page, scaled to fit.
export async function appendImageFile(merged: PDFDocument, file: MergeSourceFile, kind: "PNG" | "JPEG"): Promise<void> {
  let image;
  try {
    image = kind === "PNG" ? await merged.embedPng(file.bytes) : await merged.embedJpg(file.bytes);
  } catch {
    throw new ValidationError(file.name + " could not be read as an image.", { files: ["Could not read this image."] });
  }
  const placed = fitImageToPage(image.width, image.height);
  const page = merged.addPage([595.28, 841.89]);
  page.drawImage(image, { x: placed.x, y: placed.y, width: placed.width, height: placed.height });
}
