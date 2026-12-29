import { env } from 'cloudflare:workers'

const MAX_IMAGE_BYTES = 4 * 1024 * 1024

/** The browser sends a resized JPEG; anything else is refused. */
export async function storeJpeg(bytes: ArrayBuffer) {
  const [a, b, c] = new Uint8Array(bytes)
  if (bytes.byteLength > MAX_IMAGE_BYTES || a !== 0xff || b !== 0xd8 || c !== 0xff) {
    throw new Error('Image must be a JPEG under 4 MB')
  }
  const key = `${crypto.randomUUID()}.jpg`
  await env.IMAGES.put(key, bytes)
  return key
}
