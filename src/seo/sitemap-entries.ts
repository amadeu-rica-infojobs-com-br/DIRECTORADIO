import type { MetadataRoute } from 'next'
import { listingPath } from '@/catalog/listing-pages'
import {
  isComboListingIndexable,
  isCountryListingIndexable,
  isGenreListingIndexable,
  type ListingCounts,
} from '@/catalog/listings'
import { GENRES } from '@/lib/genres'

const STATIC_PATHS = ['/', '/generos', '/paises', '/aviso-legal', '/privacidad', '/politica-de-cookies']

/** URL indexables del sitio: páginas fijas, listados que cumplen la regla y fichas. */
export function sitemapEntries(
  counts: ListingCounts,
  stations: { slug: string; updatedAt: string }[],
  base: string,
): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = STATIC_PATHS.map((p) => ({ url: `${base}${p}` }))
  for (const g of GENRES) {
    if (isGenreListingIndexable(g)) entries.push({ url: `${base}${listingPath(undefined, g)}` })
  }
  for (const [code, n] of Object.entries(counts.byCountry)) {
    if (isCountryListingIndexable(n)) entries.push({ url: `${base}${listingPath(code)}` })
    for (const g of GENRES) {
      if (isComboListingIndexable(g, counts.byCountryGenre[code]?.[g] ?? 0))
        entries.push({ url: `${base}${listingPath(code, g)}` })
    }
  }
  for (const s of stations) {
    entries.push({ url: `${base}/emisora/${s.slug}`, lastModified: new Date(s.updatedAt) })
  }
  return entries
}
