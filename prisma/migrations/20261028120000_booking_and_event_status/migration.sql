-- Rattrapage : ces éléments avaient été ajoutés directement en base, sans migration.
-- Une base neuve ne pouvait donc pas être construite. Sans effet sur une base déjà à jour.

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "EventStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AlterTable
ALTER TABLE "artist_profiles"
  ADD COLUMN IF NOT EXISTS "bookingEmail" TEXT,
  ADD COLUMN IF NOT EXISTS "bookingPhone" TEXT,
  ADD COLUMN IF NOT EXISTS "bookingNotes" TEXT,
  ADD COLUMN IF NOT EXISTS "availableForBooking" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "stream_events" ADD COLUMN IF NOT EXISTS "city" TEXT;

ALTER TABLE "events"
  ADD COLUMN IF NOT EXISTS "createdById" TEXT,
  ADD COLUMN IF NOT EXISTS "status" "EventStatus" NOT NULL DEFAULT 'APPROVED',
  ADD COLUMN IF NOT EXISTS "rejectionReason" TEXT,
  ALTER COLUMN "artistId" DROP NOT NULL;

-- CreateTable
CREATE TABLE IF NOT EXISTS "booking_inquiries" (
    "id" TEXT NOT NULL,
    "artistId" TEXT NOT NULL,
    "senderId" TEXT,
    "senderName" TEXT NOT NULL,
    "senderEmail" TEXT NOT NULL,
    "senderPhone" TEXT,
    "eventType" TEXT NOT NULL,
    "eventDate" TIMESTAMP(3),
    "eventCity" TEXT,
    "budget" TEXT,
    "message" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "booking_inquiries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "booking_inquiries_artistId_idx" ON "booking_inquiries"("artistId");
CREATE INDEX IF NOT EXISTS "stream_events_country_idx" ON "stream_events"("country");
CREATE INDEX IF NOT EXISTS "events_createdById_idx" ON "events"("createdById");
CREATE INDEX IF NOT EXISTS "events_status_idx" ON "events"("status");

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "booking_inquiries" ADD CONSTRAINT "booking_inquiries_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "artist_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "booking_inquiries" ADD CONSTRAINT "booking_inquiries_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "events" ADD CONSTRAINT "events_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
