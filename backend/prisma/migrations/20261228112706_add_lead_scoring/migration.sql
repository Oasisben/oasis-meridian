-- CreateEnum
CREATE TYPE "LeadPriority" AS ENUM ('HIGH', 'MEDIUM', 'LOW');

-- AlterTable
ALTER TABLE "Lead" ADD COLUMN     "priority" "LeadPriority",
ADD COLUMN     "score" INTEGER,
ADD COLUMN     "scoreReasons" JSONB;
