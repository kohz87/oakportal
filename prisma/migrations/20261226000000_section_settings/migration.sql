-- The start values a section of the library gives a template (always on, on or off at the start, numbered, new page, repeat), and the numbered heading an
-- unpublished change was missing. All nullable without a default, so no row is rewritten; empty means as before (read-section-settings.ts).
ALTER TABLE "TemplatePartial" ADD COLUMN "settings" JSONB;
ALTER TABLE "TemplatePartialVersion" ADD COLUMN "settings" JSONB;
ALTER TABLE "TemplatePartialDraft" ADD COLUMN "header" VARCHAR(200), ADD COLUMN "settings" JSONB;
