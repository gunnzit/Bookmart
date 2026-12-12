import { redirect } from 'next/navigation'

// The old hub now lives at /admin (Overview). Kept so saved bookmarks still work.
export default function AdminHubRedirect() {
  redirect('/admin')
}
