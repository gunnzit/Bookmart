-- Adds the three optional columns for admin bans and the alerts bell.
-- Safe to run more than once. Nothing is deleted or changed.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "bannedAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "notifSeenAt" TIMESTAMP(3);
ALTER TABLE "Listing" ADD COLUMN IF NOT EXISTS "decidedAt" TIMESTAMP(3);
