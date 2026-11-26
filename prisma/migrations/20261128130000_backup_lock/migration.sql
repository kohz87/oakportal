-- AlterTable
ALTER TABLE "BackupSettings" ADD COLUMN "passwordVerifier" TEXT,
ADD COLUMN "lockSalt" TEXT,
ADD COLUMN "wrappedKeyCiphertext" TEXT;
