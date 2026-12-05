-- AlterTable
ALTER TABLE "User" ADD COLUMN     "educationDegree" TEXT,
ADD COLUMN     "educationInstitution" TEXT,
ADD COLUMN     "graduationYear" TEXT,
ADD COLUMN     "headline" TEXT,
ADD COLUMN     "location" TEXT,
ADD COLUMN     "selectedSkills" TEXT[] DEFAULT ARRAY[]::TEXT[];
