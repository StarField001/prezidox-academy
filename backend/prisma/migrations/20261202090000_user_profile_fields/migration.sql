-- AlterTable: richer onboarding profile
ALTER TABLE "User" ADD COLUMN     "userType" TEXT NOT NULL DEFAULT 'aspirant';
ALTER TABLE "User" ADD COLUMN     "institution" TEXT;
ALTER TABLE "User" ADD COLUMN     "department" TEXT;
ALTER TABLE "User" ADD COLUMN     "academicLevel" TEXT;
