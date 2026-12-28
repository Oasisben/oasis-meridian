-- AlterTable
ALTER TABLE "LeadAssignment" ADD COLUMN     "reason" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "coverageAreas" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "propertyTypes" "PropertyType"[] DEFAULT ARRAY[]::"PropertyType"[];
