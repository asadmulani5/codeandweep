-- AlterTable
ALTER TABLE "Submission" ADD COLUMN     "mistakeTags" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "tagged" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "CoachingSummary" (
    "userId" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CoachingSummary_pkey" PRIMARY KEY ("userId")
);

-- AddForeignKey
ALTER TABLE "CoachingSummary" ADD CONSTRAINT "CoachingSummary_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
