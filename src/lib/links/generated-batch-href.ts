/** The generated documents list showing only the documents of one generation batch. */
export function generatedBatchHref(batchId: string): string {
  return "/documents/generated?batch=" + encodeURIComponent(batchId);
}
