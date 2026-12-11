-- Kurmanji is no longer offered. Languages: English, Sorani Kurdish (ckb), Arabic.
UPDATE "Patient" SET "preferredLanguage" = 'ckb' WHERE "preferredLanguage" = 'kmr';
ALTER TABLE "Patient" DROP COLUMN "fullNameKmr";
