-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CommunicationChannel" ADD VALUE 'CALL';
ALTER TYPE "CommunicationChannel" ADD VALUE 'MEETING';
ALTER TYPE "CommunicationChannel" ADD VALUE 'NOTE';

-- AlterTable
ALTER TABLE "CompanyOfficer" ADD COLUMN     "idNumberPrefix" TEXT;

-- AlterTable
ALTER TABLE "CompanyShareholder" ADD COLUMN     "idNumberPrefix" TEXT;

-- AlterTable
ALTER TABLE "Contact" ADD COLUMN     "idNumberPrefix" TEXT;

