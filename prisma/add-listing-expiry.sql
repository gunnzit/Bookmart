-- Listing expiry, nudge emails and unsubscribe. Safe to run more than once. Nothing is deleted.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "emailOptOut" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Listing" ADD COLUMN IF NOT EXISTS "liveFrom" TIMESTAMP(3);
ALTER TABLE "Listing" ADD COLUMN IF NOT EXISTS "nudgeCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Listing" ADD COLUMN IF NOT EXISTS "expiryWarnedAt" TIMESTAMP(3);
ALTER TABLE "Conversation" ADD COLUMN IF NOT EXISTS "sellerRemindedAt" TIMESTAMP(3);
-- Books that are live today get a fresh 30 days from now (no surprise expiries)
UPDATE "Listing" SET "liveFrom" = NOW() WHERE "status" = 'active' AND "liveFrom" IS NULL;
