import { redirect } from 'next/navigation'

// Analytics is now part of /admin (Overview). Kept so saved bookmarks still work.
export default function AdminAnalyticsRedirect() {
  redirect('/admin')
}
