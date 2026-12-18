import { slugify } from '@/lib/slug'

const regionNames = new Intl.DisplayNames(['es'], { type: 'region' })

export function countryName(code: string | null): string {
  if (!code) return ''
  try {
    const name = regionNames.of(code.toUpperCase())
    return !name || name.toUpperCase() === code.toUpperCase() ? '' : name
  } catch {
    return ''
  }
}

export function flagEmoji(code: string | null): string {
  if (!code || !/^[a-zA-Z]{2}$/.test(code)) return ''
  return [...code.toUpperCase()]
    .map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65))
    .join('')
}

/**
 * Deprecated ISO codes that Intl still names with the same Spanish name as their
 * current code (e.g. UK/GB, YU/CS/RS). Their slugs would collide with the modern
 * code's slug, so the modern code wins and these get no slug of their own.
 * Found by scanning the 676 AA..ZZ pairs (see the uniqueness test).
 */
const DEPRECATED_CODES = new Set([
  'AN', 'HV', 'DY', 'BU', 'ZR', 'CS', 'YU', 'DD', 'FX', 'UK', 'NH', 'RH', 'SU', 'TP', 'VD', 'YD',
])

export function countrySlug(code: string | null): string {
  if (!code) return ''
  const upper = code.toUpperCase()
  if (upper === 'ZZ' || DEPRECATED_CODES.has(upper)) return ''
  return slugify(countryName(upper))
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
let slugToCode: Map<string, string> | null = null

function slugMap(): Map<string, string> {
  if (slugToCode) return slugToCode
  const map = new Map<string, string>()
  for (const a of LETTERS) {
    for (const b of LETTERS) {
      const code = a + b
      const slug = countrySlug(code)
      // First code wins, so a new collision is deterministic (the test flags it).
      if (slug && !map.has(slug)) map.set(slug, code)
    }
  }
  slugToCode = map
  return map
}

/** Only the exact canonical slug resolves. */
export function countryCodeFromSlug(slug: string): string | null {
  return slugMap().get(slug) ?? null
}

export function resolveCountryParam(
  param: string,
): { code: string; canonical: boolean } | null {
  const exact = countryCodeFromSlug(param)
  if (exact) return { code: exact, canonical: true }

  let decoded = param
  try {
    decoded = decodeURIComponent(param)
  } catch {
    // malformed escape sequence: fall back to the raw param
  }
  const normalized = countryCodeFromSlug(slugify(decoded))
  if (normalized) return { code: normalized, canonical: false }

  if (/^[a-zA-Z]{2}$/.test(param)) {
    // Go through the name so deprecated codes (UK) land on the canonical one (GB).
    const byName = countryCodeFromSlug(slugify(countryName(param)))
    if (byName) return { code: byName, canonical: false }
  }
  return null
}
