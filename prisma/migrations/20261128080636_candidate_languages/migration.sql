-- CreateTable
CREATE TABLE "CandidateLanguage" (
    "candidateId" TEXT NOT NULL,
    "languageCode" TEXT NOT NULL,
    "level" "LanguageLevel" NOT NULL,

    CONSTRAINT "CandidateLanguage_pkey" PRIMARY KEY ("candidateId","languageCode")
);

-- AddForeignKey
ALTER TABLE "CandidateLanguage" ADD CONSTRAINT "CandidateLanguage_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "CandidateProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
