// Launch offer: a seller's first approved listing is featured free.
// Runs only on the server, right after the admin approves a listing.
// Change LAUNCH_FREE_FEATURE_UNTIL to move the cut-off. Length matches the cheapest paid plan.
import { prisma } from '@/lib/chat'
import { FEATURE_TIERS, isFeaturedNow, nextFeaturedUntil } from '@/lib/featured'

// Last moment the offer applies: end of 21 January 2027, India time
export const LAUNCH_FREE_FEATURE_UNTIL = new Date('2027-01-21T23:59:59+05:30')

// Same number of days as the ₹19 plan
export const LAUNCH_FREE_FEATURE_DAYS = Math.min(...FEATURE_TIERS.map(t => t.days))

export function launchOfferOpen(now = Date.now()) {
  return now <= LAUNCH_FREE_FEATURE_UNTIL.getTime()
}

// Features the listing for free if the offer is open and this is the seller's first approved book.
// Never throws: approval must not fail because of the offer.
export async function applyLaunchFreeFeature(listingId: string): Promise<boolean> {
  try {
    if (!launchOfferOpen()) return false

    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      select: { id: true, sellerId: true, status: true, featured: true, featuredUntil: true },
    })
    if (!listing || listing.status !== 'active') return false
    if (isFeaturedNow(listing)) return false

    // First approved book only: the seller has no other book that was ever approved (live or sold)
    const others = await prisma.listing.count({
      where: { sellerId: listing.sellerId, id: { not: listing.id }, status: 'active' },
    })
    if (others > 0) return false

    await prisma.listing.update({
      where: { id: listing.id },
      data: { featured: true, featuredUntil: nextFeaturedUntil(null, LAUNCH_FREE_FEATURE_DAYS) },
    })
    return true
  } catch (e) {
    console.error('Launch free feature error:', e)
    return false
  }
}
