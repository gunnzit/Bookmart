'use client'
import PageShell from '@/components/PageShell'

export default function PrivacyPage() {
  return (
    <PageShell title="Privacy Policy" subtitle="Last updated: December 2026">
      <div className="bg-white rounded-[20px] p-6 wr-stk text-[14px] leading-[1.8] text-[#4f4633] [&_h2]:text-[17px] [&_h2]:font-bold [&_h2]:text-[#1C1916] [&_h2]:mt-7 [&_h2]:mb-2 [&_h2:first-child]:mt-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2 [&_li]:mb-1 [&_li]:marker:text-[#FD6830] [&_a]:font-semibold [&_a]:text-[#C94A17] [&_a:hover]:underline [&_strong]:text-[#1C1916]">

        <h2>1. Information We Collect</h2>
        <p>When you use wrap&amp;read, we collect the following information:</p>
        <ul>
          <li><strong>Account info:</strong> Your name, email address, and profile photo when you sign in with Google or with your email (through Clerk).</li>
          <li><strong>Phone number:</strong> Your WhatsApp number, which you add once before your first listing. It is used so buyers can contact you and so we can reach you about your books.</li>
          <li><strong>Messages:</strong> Chats and price offers you send to other users on wrap&amp;read, stored so the conversation can be shown to both of you.</li>
          <li><strong>Listing data:</strong> Photos, titles, prices, and descriptions you post.</li>
          <li><strong>Usage data:</strong> Pages visited, listings viewed, and actions taken on the platform.</li>
        </ul>

        <h2>2. How We Use Your Information</h2>
        <p>We use the information we collect to:</p>
        <ul>
          <li>Display your listings to potential buyers on the wrap&amp;read marketplace.</li>
          <li>Allow buyers to contact you via WhatsApp when they tap the contact button on your listing.</li>
          <li>Send you emails and WhatsApp messages about your listings: when a listing is approved or not approved, when a buyer messages you, a reminder if a buyer is waiting for your reply, tips if a listing gets no messages, and a notice before and when a listing expires. Listings stay live for 30 days and can be renewed. You can turn off the tips emails with the link at the bottom of them.</li>
          <li>Improve the platform and prevent misuse.</li>
          <li>Process payments for featured listings and school kit bundles via Razorpay.</li>
        </ul>

        <h2>3. How We Share Your Information</h2>
        <p>We do not sell your personal information. Your WhatsApp number is only shared with buyers who explicitly tap the &quot;Contact on WhatsApp&quot; button on your listing. We share data with:</p>
        <ul>
          <li><strong>Clerk:</strong> For authentication (Google Sign-In).</li>
          <li><strong>Razorpay:</strong> For payment processing. Razorpay&apos;s privacy policy applies to payment data.</li>
          <li><strong>Supabase:</strong> For storing listing images.</li>
          <li><strong>Vercel / Neon:</strong> For hosting and database services.</li>
          <li><strong>Resend:</strong> For sending emails about your account and listings.</li>
          <li><strong>Meta (WhatsApp):</strong> For sending WhatsApp notifications, where available.</li>
        </ul>

        <h2>4. Data Storage and Security</h2>
        <p>Your data is stored securely on Neon PostgreSQL and Supabase cloud infrastructure. We use industry-standard encryption for data in transit (HTTPS). While we take reasonable precautions, no system is 100% secure. Please do not share sensitive financial information on the platform.</p>

        <h2>5. Your Rights</h2>
        <p>You have the right to:</p>
        <ul>
          <li>Access the personal data we hold about you.</li>
          <li>Request deletion of your account and associated data.</li>
          <li>Update or correct your information via your profile.</li>
          <li>Remove your listings at any time.</li>
        </ul>
        <p>To exercise these rights, contact us at <a href="mailto:buddybookx@gmail.com">buddybookx@gmail.com</a>.</p>

        <h2>6. Cookies</h2>
        <p>wrap&amp;read uses cookies for authentication (via Clerk) and to remember your preferences. You can disable cookies in your browser settings, but this may affect functionality.</p>

        <h2>7. Children&apos;s Privacy</h2>
        <p>wrap&amp;read is intended for users aged 13 and above. We do not knowingly collect personal information from children under 13. If you believe a child has provided us with personal information, please contact us immediately.</p>

        <h2>8. Changes to This Policy</h2>
        <p>We may update this Privacy Policy from time to time. We will notify users of significant changes via a notice on the platform. Continued use of wrap&amp;read after changes constitutes acceptance of the updated policy.</p>
      </div>
      <div className="mt-6 text-center text-[12px] text-[#817661]">
        wrap&amp;read · Bedi Book Store · Sector 40-C, Chandigarh
      </div>
    </PageShell>
  )
}
