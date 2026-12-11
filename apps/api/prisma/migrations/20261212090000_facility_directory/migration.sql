-- AlterTable
ALTER TABLE "Facility" ADD COLUMN     "open24h" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "services" TEXT[] DEFAULT ARRAY[]::TEXT[];
