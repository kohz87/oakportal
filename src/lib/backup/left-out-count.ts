// How many files a finished backup had to leave out (missing or damaged on disk), from its manifest. Zero when it cannot be read.
export function leftOutCount(manifest: unknown): number {
  if (typeof manifest !== "object" || manifest === null) return 0;
  const { missingFiles, missingTemplateFiles } = manifest as Record<string, unknown>;
  return [missingFiles, missingTemplateFiles].reduce<number>((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0);
}
