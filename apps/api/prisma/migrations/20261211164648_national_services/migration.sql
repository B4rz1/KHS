-- CreateEnum
CREATE TYPE "Modality" AS ENUM ('XRAY', 'CT', 'MRI', 'ULTRASOUND', 'MAMMOGRAPHY', 'FLUOROSCOPY');

-- CreateEnum
CREATE TYPE "ImagingStatus" AS ENUM ('ORDERED', 'SCHEDULED', 'PERFORMED', 'REPORTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "AdmissionStatus" AS ENUM ('ADMITTED', 'DISCHARGED');

-- CreateEnum
CREATE TYPE "EdStatus" AS ENUM ('WAITING', 'IN_TREATMENT', 'ADMITTED', 'DISCHARGED', 'LEFT');

-- CreateEnum
CREATE TYPE "MedicineStatus" AS ENUM ('REGISTERED', 'SUSPENDED', 'RECALLED');

-- AlterEnum
ALTER TYPE "ClinicianRole" ADD VALUE 'MINISTRY';

-- AlterTable
ALTER TABLE "Facility" ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "bedCount" INTEGER,
ADD COLUMN     "licenceNumber" TEXT;

-- CreateTable
CREATE TABLE "ImagingOrder" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "patientId" UUID NOT NULL,
    "orderedById" UUID NOT NULL,
    "fromFacilityId" UUID,
    "centreId" UUID NOT NULL,
    "modality" "Modality" NOT NULL,
    "bodyPart" TEXT NOT NULL,
    "clinicalQuestion" TEXT NOT NULL,
    "priority" "Priority" NOT NULL DEFAULT 'ROUTINE',
    "contrast" BOOLEAN NOT NULL DEFAULT false,
    "pregnancyStatus" TEXT,
    "status" "ImagingStatus" NOT NULL DEFAULT 'ORDERED',
    "scheduledAt" TIMESTAMP(3),
    "performedAt" TIMESTAMP(3),
    "radiationDose" TEXT,
    "findings" TEXT,
    "impression" TEXT,
    "critical" BOOLEAN NOT NULL DEFAULT false,
    "reportedAt" TIMESTAMP(3),
    "reportedById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ImagingOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ward" (
    "id" UUID NOT NULL,
    "facilityId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "specialty" TEXT NOT NULL,

    CONSTRAINT "Ward_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bed" (
    "id" UUID NOT NULL,
    "wardId" UUID NOT NULL,
    "label" TEXT NOT NULL,

    CONSTRAINT "Bed_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Admission" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "patientId" UUID NOT NULL,
    "facilityId" UUID NOT NULL,
    "wardId" UUID NOT NULL,
    "bedId" UUID,
    "attendingId" UUID,
    "source" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "AdmissionStatus" NOT NULL DEFAULT 'ADMITTED',
    "admittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expectedDischarge" TIMESTAMP(3),
    "dischargedAt" TIMESTAMP(3),
    "dischargeSummary" TEXT,

    CONSTRAINT "Admission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EdVisit" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "patientId" UUID NOT NULL,
    "facilityId" UUID NOT NULL,
    "arrivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "arrivalMode" TEXT NOT NULL,
    "complaint" TEXT NOT NULL,
    "triage" INTEGER,
    "observations" JSONB,
    "status" "EdStatus" NOT NULL DEFAULT 'WAITING',
    "seenAt" TIMESTAMP(3),
    "seenById" UUID,
    "outcomeAt" TIMESTAMP(3),
    "outcomeNote" TEXT,
    "admissionId" UUID,

    CONSTRAINT "EdVisit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Medicine" (
    "id" UUID NOT NULL,
    "registrationNo" TEXT NOT NULL,
    "genericName" TEXT NOT NULL,
    "brandName" TEXT NOT NULL,
    "form" TEXT NOT NULL,
    "strength" TEXT NOT NULL,
    "manufacturer" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "atcCode" TEXT,
    "officialPriceIQD" INTEGER,
    "controlled" BOOLEAN NOT NULL DEFAULT false,
    "essential" BOOLEAN NOT NULL DEFAULT false,
    "status" "MedicineStatus" NOT NULL DEFAULT 'REGISTERED',
    "statusNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Medicine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MedicineBatch" (
    "id" UUID NOT NULL,
    "medicineId" UUID NOT NULL,
    "batchNo" TEXT NOT NULL,
    "expiresOn" DATE NOT NULL,
    "qcPassed" BOOLEAN NOT NULL DEFAULT true,
    "status" "MedicineStatus" NOT NULL DEFAULT 'REGISTERED',
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MedicineBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockItem" (
    "id" UUID NOT NULL,
    "facilityId" UUID NOT NULL,
    "medicineId" UUID NOT NULL,
    "batchNo" TEXT NOT NULL,
    "expiresOn" DATE NOT NULL,
    "quantity" INTEGER NOT NULL,
    "reorderLevel" INTEGER NOT NULL DEFAULT 20,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiseaseNotification" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "disease" TEXT NOT NULL,
    "certainty" TEXT NOT NULL,
    "patientId" UUID NOT NULL,
    "facilityId" UUID NOT NULL,
    "reportedById" UUID NOT NULL,
    "governorate" TEXT NOT NULL,
    "onsetDate" DATE,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiseaseNotification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ImagingOrder_reference_key" ON "ImagingOrder"("reference");

-- CreateIndex
CREATE INDEX "ImagingOrder_centreId_status_idx" ON "ImagingOrder"("centreId", "status");

-- CreateIndex
CREATE INDEX "ImagingOrder_patientId_idx" ON "ImagingOrder"("patientId");

-- CreateIndex
CREATE UNIQUE INDEX "Ward_facilityId_name_key" ON "Ward"("facilityId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Bed_wardId_label_key" ON "Bed"("wardId", "label");

-- CreateIndex
CREATE UNIQUE INDEX "Admission_reference_key" ON "Admission"("reference");

-- CreateIndex
CREATE INDEX "Admission_facilityId_status_idx" ON "Admission"("facilityId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "EdVisit_reference_key" ON "EdVisit"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "EdVisit_admissionId_key" ON "EdVisit"("admissionId");

-- CreateIndex
CREATE INDEX "EdVisit_facilityId_status_idx" ON "EdVisit"("facilityId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Medicine_registrationNo_key" ON "Medicine"("registrationNo");

-- CreateIndex
CREATE INDEX "Medicine_genericName_idx" ON "Medicine"("genericName");

-- CreateIndex
CREATE UNIQUE INDEX "MedicineBatch_medicineId_batchNo_key" ON "MedicineBatch"("medicineId", "batchNo");

-- CreateIndex
CREATE UNIQUE INDEX "StockItem_facilityId_medicineId_batchNo_key" ON "StockItem"("facilityId", "medicineId", "batchNo");

-- CreateIndex
CREATE UNIQUE INDEX "DiseaseNotification_reference_key" ON "DiseaseNotification"("reference");

-- CreateIndex
CREATE INDEX "DiseaseNotification_disease_createdAt_idx" ON "DiseaseNotification"("disease", "createdAt");

-- AddForeignKey
ALTER TABLE "ImagingOrder" ADD CONSTRAINT "ImagingOrder_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImagingOrder" ADD CONSTRAINT "ImagingOrder_orderedById_fkey" FOREIGN KEY ("orderedById") REFERENCES "Clinician"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImagingOrder" ADD CONSTRAINT "ImagingOrder_fromFacilityId_fkey" FOREIGN KEY ("fromFacilityId") REFERENCES "Facility"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImagingOrder" ADD CONSTRAINT "ImagingOrder_centreId_fkey" FOREIGN KEY ("centreId") REFERENCES "Facility"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImagingOrder" ADD CONSTRAINT "ImagingOrder_reportedById_fkey" FOREIGN KEY ("reportedById") REFERENCES "Clinician"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ward" ADD CONSTRAINT "Ward_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "Facility"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bed" ADD CONSTRAINT "Bed_wardId_fkey" FOREIGN KEY ("wardId") REFERENCES "Ward"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Admission" ADD CONSTRAINT "Admission_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Admission" ADD CONSTRAINT "Admission_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "Facility"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Admission" ADD CONSTRAINT "Admission_wardId_fkey" FOREIGN KEY ("wardId") REFERENCES "Ward"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Admission" ADD CONSTRAINT "Admission_bedId_fkey" FOREIGN KEY ("bedId") REFERENCES "Bed"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Admission" ADD CONSTRAINT "Admission_attendingId_fkey" FOREIGN KEY ("attendingId") REFERENCES "Clinician"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EdVisit" ADD CONSTRAINT "EdVisit_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EdVisit" ADD CONSTRAINT "EdVisit_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "Facility"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EdVisit" ADD CONSTRAINT "EdVisit_seenById_fkey" FOREIGN KEY ("seenById") REFERENCES "Clinician"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EdVisit" ADD CONSTRAINT "EdVisit_admissionId_fkey" FOREIGN KEY ("admissionId") REFERENCES "Admission"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicineBatch" ADD CONSTRAINT "MedicineBatch_medicineId_fkey" FOREIGN KEY ("medicineId") REFERENCES "Medicine"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockItem" ADD CONSTRAINT "StockItem_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "Facility"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockItem" ADD CONSTRAINT "StockItem_medicineId_fkey" FOREIGN KEY ("medicineId") REFERENCES "Medicine"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiseaseNotification" ADD CONSTRAINT "DiseaseNotification_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiseaseNotification" ADD CONSTRAINT "DiseaseNotification_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "Facility"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiseaseNotification" ADD CONSTRAINT "DiseaseNotification_reportedById_fkey" FOREIGN KEY ("reportedById") REFERENCES "Clinician"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
