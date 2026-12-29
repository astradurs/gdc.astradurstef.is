const MONTHS =
  'janúar febrúar mars apríl maí júní júlí ágúst september október nóvember desember'.split(' ')

/**
 * The Workers runtime has no Icelandic locale data, so `toLocaleString("is-IS")`
 * gives English on the server and Icelandic in the browser. Iceland is always UTC.
 */
export function formatDate(d: Date) {
  const time = d.toISOString().slice(11, 16)
  return `${d.getUTCDate()}. ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()} kl. ${time}`
}
