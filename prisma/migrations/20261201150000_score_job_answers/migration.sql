-- Score's answer to an Ask Score question, posted back with the post_score_reply tool. Additive: three nullable columns.
ALTER TABLE "ScoreJobLink" ADD COLUMN "answer" TEXT,
ADD COLUMN "answeredAt" TIMESTAMP(3),
ADD COLUMN "answeredBy" TEXT;
