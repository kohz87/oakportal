-- Ask Score "Clear": a person hides their questions from the window without deleting them; the Earlier questions page still lists them. Additive: one nullable column.
ALTER TABLE "ScoreJobLink" ADD COLUMN "hiddenAt" TIMESTAMP(3);
