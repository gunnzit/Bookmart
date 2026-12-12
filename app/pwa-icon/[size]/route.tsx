// App icons for the home screen and browser tab.
// The artwork is the wrap&read app icon from the brand book, saved as PNGs in /public/icons.
// /pwa-icon/192, /pwa-icon/512 and /pwa-icon/180 keep working and point to those files.

const ALLOWED = [180, 192, 512]

export async function GET(req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size: raw } = await params
  const size = Number(raw)
  if (!ALLOWED.includes(size)) return new Response('Not found', { status: 404 })

  return Response.redirect(new URL(`/icons/icon-${size}.png`, req.url), 308)
}
