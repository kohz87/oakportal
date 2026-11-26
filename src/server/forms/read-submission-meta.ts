// The review stamp kept in FormSubmission.metadata. Null when the response has not been marked reviewed.
export function readSubmissionMeta(raw: unknown): { reviewedAt: string | null; reviewedById: string | null } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { reviewedAt: null, reviewedById: null };
  const meta = raw as Record<string, unknown>;
  return {
    reviewedAt: typeof meta.reviewedAt === "string" ? meta.reviewedAt : null,
    reviewedById: typeof meta.reviewedById === "string" ? meta.reviewedById : null,
  };
}
