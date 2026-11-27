-- AlterTable
ALTER TABLE "BackupSettings" ADD COLUMN "scryptLogN" INTEGER,
ADD COLUMN "scryptR" INTEGER,
ADD COLUMN "scryptP" INTEGER;

-- Locks made before these columns used the fixed defaults (logN 17, r 8, p 1).
UPDATE "BackupSettings" SET "scryptLogN" = 17, "scryptR" = 8, "scryptP" = 1 WHERE "passwordVerifier" IS NOT NULL;
