// Switches for parts of the site that are not open yet.
// School sets restart in March 2027: change SETS_OPEN to true then, and the tabs, pages and Home card come back.
export const SETS_OPEN = false
export const BOOKS_OPEN = false

// Sellers must confirm their WhatsApp number before listing. They send us a pre-typed WhatsApp message
// with a code (components/WhatsAppVerify), so no Meta billing is needed. Change to false to only ask for the number.
export const PHONE_OTP_REQUIRED = true

// "Continue with WhatsApp" on the sign-in page. Off: it needs Meta billing to send codes.
export const WHATSAPP_SIGNIN = false