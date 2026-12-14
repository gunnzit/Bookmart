// Launch offer dates, safe to use on any page (no database here).
// The server side that actually features the book is lib/launch-feature.ts.
import { FEATURE_TIERS } from '@/lib/featured'

// Last moment the offer applies: end of 21 January 2027, India time. Change this to move the cut-off.
export const LAUNCH_FREE_FEATURE_UNTIL = new Date('2027-01-21T23:59:59+05:30')

// Same number of days as the cheapest paid plan
export const LAUNCH_FREE_FEATURE_DAYS = Math.min(...FEATURE_TIERS.map(t => t.days))

export function launchOfferOpen(now = Date.now()) {
  return now <= LAUNCH_FREE_FEATURE_UNTIL.getTime()
}
