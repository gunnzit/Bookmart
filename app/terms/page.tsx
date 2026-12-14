'use client'
import PageShell from '@/components/PageShell'

export default function TermsPage() {
  return (
    <PageShell title="Terms & Conditions" subtitle="Last updated: December 2026">
      <div className="bg-white rounded-[20px] p-6 wr-stk text-[14px] leading-[1.8] text-[#4f4633] [&_h2]:text-[17px] [&_h2]:font-bold [&_h2]:text-[#1C1916] [&_h2]:mt-7 [&_h2]:mb-2 [&_h2:first-child]:mt-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2 [&_li]:mb-1 [&_li]:marker:text-[#FD6830] [&_a]:font-semibold [&_a]:text-[#C94A17] [&_a:hover]:underline [&_strong]:text-[#1C1916]">

        <h2>1. Acceptance of Terms</h2>
        <p>By accessing or using wrap&amp;read, you agree to be bound by these Terms and Conditions. If you do not agree, please do not use the platform. wrap&amp;read is operated by Bedi Book Store, Sector 40-C, Chandigarh.</p>

        <h2>2. What wrap&amp;read Is</h2>
        <p>wrap&amp;read is a peer-to-peer marketplace for students in the Chandigarh Tricity area to buy and sell second-hand books, notebooks, and stationery. wrap&amp;read also offers pre-assembled school kit bundles through Bedi Book Store. We are a platform — we do not own, inspect, or guarantee the quality of user-posted listings.</p>

        <h2>3. User Accounts</h2>
        <ul>
          <li>You must be at least 13 years old to create an account.</li>
          <li>You are responsible for maintaining the security of your account.</li>
          <li>You must provide accurate information, including a valid WhatsApp number when posting listings.</li>
          <li>You may not use another person's account or create multiple accounts to circumvent restrictions.</li>
        </ul>

        <h2>4. Listing Rules</h2>
        <p>When posting a listing, you agree that:</p>
        <ul>
          <li>You own the item and have the right to sell it.</li>
          <li>All information (title, price, condition, photos) is accurate and not misleading.</li>
          <li>You will only list books, notebooks, stationery, art supplies, and educational materials.</li>
          <li>You will not post offensive, fake, or spam listings.</li>
          <li>You understand listings are subject to review and may be rejected or removed at our discretion.</li>
          <li>At least 2 photos are required, including one showing the MRP/price tag.</li>
          <li>The selling price must be lower than the MRP.</li>
          <li>Listings stay live for 30 days after approval. After that they are hidden until you renew them, which you can do with one tap from the email we send or from My listings.</li>
          <li>Please mark a book as sold once it is gone, so buyers do not wait for it.</li>
        </ul>

        <h2>5. Transactions & Safety</h2>
        <p>wrap&amp;read does not process payments between buyers and sellers for peer-to-peer listings — all deals happen directly between the buyer and the seller, through wrap&amp;read chat or WhatsApp. We strongly recommend:</p>
        <ul>
          <li>Meeting in a public place (school campus, café, mall).</li>
          <li>Inspecting the item before paying.</li>
          <li>Never paying in advance or sharing OTPs or bank details.</li>
          <li>Bringing a friend when meeting a stranger.</li>
        </ul>
        <p>wrap&amp;read is not responsible for any disputes, fraud, or losses arising from peer-to-peer transactions.</p>

        <h2>6. Payments (Featured Listings & School Kits)</h2>
        <p>Payments for featured listings and Bedi Book Store school kit bundles are processed securely via Razorpay. By making a payment, you agree to Razorpay's terms of service. Featured listing fees are non-refundable once the listing has been featured. School kit orders are subject to our refund policy below.</p>

        <h2>7. Refund Policy</h2>
        <ul>
          <li><strong>Featured listings:</strong> Non-refundable once activated.</li>
          <li><strong>School kit bundles:</strong> Full refund if cancelled before dispatch. No refund after delivery unless items are incorrect or damaged — contact us within 48 hours of delivery.</li>
          <li>To request a refund, contact <a href="mailto:buddybookx@gmail.com">buddybookx@gmail.com</a> or WhatsApp <a href="https://wa.me/918872235738">+91 88722 35738</a>.</li>
        </ul>

        <h2>8. Prohibited Conduct</h2>
        <p>You may not:</p>
        <ul>
          <li>Post false, misleading, or fraudulent listings.</li>
          <li>Harass, threaten, or abuse other users.</li>
          <li>Attempt to scrape, reverse-engineer, or exploit the platform.</li>
          <li>Use wrap&amp;read to sell stolen or counterfeit goods.</li>
          <li>Create fake reviews or manipulate ratings.</li>
        </ul>
        <p>Violations may result in immediate account suspension and reporting to authorities if necessary.</p>

        <h2>9. Intellectual Property</h2>
        <p>The wrap&amp;read name, logo, and platform design are owned by Bedi Book Store. User-uploaded content (photos, descriptions) remains your property, but by posting you grant wrap&amp;read a non-exclusive licence to display it on the platform.</p>

        <h2>10. Disclaimer of Warranties</h2>
        <p>wrap&amp;read is provided "as is" without warranties of any kind. We do not guarantee the accuracy of listings, the behaviour of users, or uninterrupted access to the platform.</p>

        <h2>11. Limitation of Liability</h2>
        <p>To the maximum extent permitted by law, wrap&amp;read and Bedi Book Store shall not be liable for any indirect, incidental, or consequential damages arising from your use of the platform, including losses from peer-to-peer transactions.</p>

        <h2>12. Governing Law</h2>
        <p>These Terms are governed by the laws of India. Any disputes shall be subject to the jurisdiction of courts in Chandigarh, Punjab.</p>

        <h2>13. Contact</h2>
        <p>For any questions about these Terms, contact us at <a href="mailto:buddybookx@gmail.com">buddybookx@gmail.com</a> or visit Bedi Book Store, Sector 40-C, Chandigarh.</p>
      </div>
      <div className="mt-6 text-center text-[12px] text-[#817661]">
        wrap&amp;read · Bedi Book Store · Sector 40-C, Chandigarh
      </div>
    </PageShell>
  )
}
