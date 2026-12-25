-- The questions of a form as they were asked, kept with each new response. Additive only: one nullable column, no row is changed. Empty means
-- "sent before the wording was kept": such a response shows today's wording.
ALTER TABLE "FormSubmission" ADD COLUMN "askedQuestions" JSONB;
