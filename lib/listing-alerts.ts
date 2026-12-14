import { prisma } from '@/lib/chat'
import { sendWhatsApp, sendWhatsAppTemplate } from '@/lib/whatsapp'
import { sendEmail, layout, firstNameOf } from '@/lib/email'

const APP_BASE = process.env.NEXT_PUBLIC_APP_URL || 'https://wrapandread.in'
const LANG = process.env.META_LISTING_TEMPLATE_LANG || 'en'

const priceText = (p: number) => (Number(p) === 0 ? 'Free' : '₹' + p)

// Sends the approved template when its name is set in Vercel, otherwise plain text
// (plain text only reaches people who messaged your number in the last 24 hours).
async function send(phone: string, template: string | undefined, params: string[], fallback: string) {
  if (template) await sendWhatsAppTemplate(phone, template, LANG, params)
  else await sendWhatsApp(phone, fallback)
}

// Where admin emails go (set ADMIN_EMAIL in Vercel to change)
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'wrapandread0@gmail.com'

// To the admin: a seller just listed a book. By email, and on WhatsApp when ADMIN_WHATSAPP is set.
// WhatsApp template name: META_ADMIN_LISTING_TEMPLATE
export async function notifyAdminNewListing(listing: { id: string; title: string; price: number; sellerId: string }) {
  const seller = await prisma.user.findUnique({ where: { id: listing.sellerId }, select: { name: true } }).catch(() => null)
  const sellerName = seller?.name || 'A seller'
  const view = `${APP_BASE}/listing/${listing.id}`
  const approve = `${APP_BASE}/api/listings/${listing.id}/approve?action=approve`

  try {
    await sendEmail(
      ADMIN_EMAIL,
      `New listing to approve: ${listing.title}`,
      layout({
        heading: 'New listing to approve',
        paragraphs: [
          `${sellerName} listed "${listing.title}" for ${priceText(listing.price)}.`,
          'Check that the front cover and the MRP tag are clear, then approve it. You must be signed in to wrap&read as the admin. To reject it or edit it, open the admin listings page.',
        ],
        button: { label: 'Approve', href: approve },
        footer: `<a href="${view}" style="color:#8a7d66">View the listing</a> · <a href="${APP_BASE}/admin/listings" style="color:#8a7d66">Admin listings</a>`,
      })
    )
  } catch (e) {
    console.error('Admin email failed', e)
  }

  try {
    const phone = process.env.ADMIN_WHATSAPP
    if (!phone) return
    await send(
      phone,
      process.env.META_ADMIN_LISTING_TEMPLATE,
      [listing.title, priceText(listing.price), sellerName, view, approve],
      `📥 New listing to approve\n\n📚 ${listing.title}\n💰 ${priceText(listing.price)}\n👤 ${sellerName}\n\nView: ${view}\nApprove: ${approve}`
    )
  } catch (e) {
    console.error('Admin alert failed', e)
  }
}

// To the seller: their listing was approved or rejected. Sent by email, and on WhatsApp when they have a number.
// WhatsApp template names: META_LISTING_LIVE_TEMPLATE and META_LISTING_REJECTED_TEMPLATE
export async function notifySellerDecision(listingId: string, approved: boolean) {
  const listing = await prisma.listing
    .findUnique({
      where: { id: listingId },
      select: { id: true, title: true, price: true, featured: true, seller: { select: { phone: true, email: true, name: true } } },
    })
    .catch(() => null)
  if (!listing) return
  const seller = listing.seller
  const link = `${APP_BASE}/listing/${listing.id}`

  // Email
  try {
    const hi = `Hi ${firstNameOf(seller?.name)},`
    if (approved) {
      const paras = [
        hi,
        `Your book "${listing.title}" (${priceText(listing.price)}) is now live on wrap&read. Students nearby can find it and message you in the app.`,
      ]
      if (listing.featured) paras.push('As a launch thank-you, it is also featured free for 3 days, so it shows first on Home and the Marketplace.')
      paras.push('We will email you when a buyer messages you. Reply in the chat on wrap&read, then meet in a public place in daylight.')
      await sendEmail(seller?.email, `Your book is live: ${listing.title}`, layout({ heading: 'Your book is live 🎉', paragraphs: paras, button: { label: 'See your listing', href: link } }))
    } else {
      await sendEmail(
        seller?.email,
        `Your listing was not approved: ${listing.title}`,
        layout({
          heading: 'Your listing was not approved',
          paragraphs: [
            hi,
            `We could not approve "${listing.title}". Usually this is because the front cover or the MRP tag is not clear in the photos.`,
            'Please take clear photos of both and list it again. It only takes a minute.',
          ],
          button: { label: 'List it again', href: `${APP_BASE}/sell` },
        })
      )
    }
  } catch (e) {
    console.error('Seller email failed', e)
  }

  // WhatsApp
  try {
    const phone = seller?.phone
    if (!phone) return
    if (approved) {
      await send(
        phone,
        process.env.META_LISTING_LIVE_TEMPLATE,
        [listing.title, priceText(listing.price), link],
        `✅ Your listing is live on wrap&read!\n\n📚 ${listing.title}\n💰 ${priceText(listing.price)}\n\nView it here: ${link}\n\nBedi Book Store · wrap&read`
      )
    } else {
      await send(
        phone,
        process.env.META_LISTING_REJECTED_TEMPLATE,
        [listing.title],
        `❌ Your listing was not approved.\n\n📚 ${listing.title}\n\nPlease check your photos (the cover and the MRP tag must be visible) and list it again.\n\nQuestions? Chat with us: https://wa.me/918872235738\n\nBedi Book Store · wrap&read`
      )
    }
  } catch (e) {
    console.error('Seller alert failed', e)
  }
}

// To the admin: someone reported a listing. By email, and on WhatsApp when ADMIN_WHATSAPP is set.
// WhatsApp template name: META_ADMIN_REPORT_TEMPLATE  (variables: book, reason, number of reports, note, link)
export async function notifyAdminReport(listingId: string, reason: string, note: string, count: number) {
  const listing = await prisma.listing.findUnique({ where: { id: listingId }, select: { title: true } }).catch(() => null)
  const title = listing?.title || 'A listing'
  const link = `${APP_BASE}/listing/${listingId}`
  const shownNote = note || 'No note'

  try {
    await sendEmail(
      ADMIN_EMAIL,
      `Listing reported (${count}): ${title}`,
      layout({
        heading: 'A listing was reported',
        paragraphs: [`"${title}"`, `Reason: ${reason}`, `Reports so far: ${count}`, `Note: ${shownNote}`],
        button: { label: 'Review it', href: link },
        footer: `<a href="${APP_BASE}/admin/listings" style="color:#8a7d66">Admin listings</a> (hide, ban or delete from there)`,
      })
    )
  } catch (e) {
    console.error('Report email failed', e)
  }

  try {
    const phone = process.env.ADMIN_WHATSAPP
    if (!phone) return
    await send(
      phone,
      process.env.META_ADMIN_REPORT_TEMPLATE,
      [title, reason, String(count), shownNote, link],
      `🚩 A listing was reported\n\nBook: ${title}\nReason: ${reason}\nReports so far: ${count}\nNote: ${shownNote}\n\nReview it: ${link}`
    )
  } catch (e) {
    console.error('Report alert failed', e)
  }
}
