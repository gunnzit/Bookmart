// Switches for parts of the site that are not open yet.
// School sets restart in March 2027: change SETS_OPEN to true then, and the tabs, pages and Home card come back.
export const SETS_OPEN = false
export const BOOKS_OPEN = false

// Off for launch: sellers just type their WhatsApp number once (no code check). Every listing is still
// approved by the admin, and sellers sign in with Google. Change to true to bring back the WhatsApp check
// (components/WhatsAppVerify), which needs the Meta app to be Live.
export const PHONE_OTP_REQUIRED = false

// "Continue with WhatsApp" on the sign-in page. Off: it needs Meta billing to send codes.
export const WHATSAPP_SIGNIN = false