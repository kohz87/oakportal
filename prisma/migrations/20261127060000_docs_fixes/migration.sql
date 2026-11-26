-- Document request links expire. Null keeps older requests open as they were.
-- AlterTable
ALTER TABLE "ClientRequest" ADD COLUMN "expiresAt" TIMESTAMP(3);
