import type { MetadataRoute } from 'next'
import { getCachedIndexableStations, getCachedListingCounts } from '@/catalog/listings-cached'
import { SITE_URL } from '@/seo/site'
import { sitemapEntries } from '@/seo/sitemap-entries'

// Evita consultar la base de datos durante el build; los datos salen de la caché de 5 horas.
export const dynamic = 'force-dynamic'

const MAX_URLS = 45000

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [counts, stations] = await Promise.all([getCachedListingCounts(), getCachedIndexableStations()])
  const entries = sitemapEntries(counts, stations, SITE_URL)
  if (entries.length > MAX_URLS) {
    console.warn(`sitemap: ${entries.length} URLs exceed ${MAX_URLS}; split it with generateSitemaps`)
  }
  return entries
}
