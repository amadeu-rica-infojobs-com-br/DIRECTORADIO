import type { StationDetailData } from '@/catalog/queries'
import { t } from '@/i18n'
import { countryName, countrySlug } from '@/lib/country'
import { genreLabel } from '@/lib/genres'
import { toSafeLogoUrl } from '@/lib/logo'
import { isHttpUrl } from '@/lib/url'
import { genrePhrase } from '@/catalog/listing-pages'

export function stationJsonLd(s: StationDetailData, url: string): Record<string, unknown> {
  const logo = toSafeLogoUrl(s.logoUrl)
  return {
    '@context': 'https://schema.org',
    '@type': 'RadioStation',
    name: s.name,
    url,
    ...(logo && { logo, image: logo }),
    ...(isHttpUrl(s.homepageUrl) && { sameAs: [s.homepageUrl] }),
    ...(countrySlug(s.countryCode) && { address: { '@type': 'PostalAddress', addressCountry: s.countryCode!.toUpperCase() } }),
    ...(s.languageCodes.length > 0 && { knowsLanguage: s.languageCodes }),
    keywords: genreLabel(s.genre),
    ...(s.ratingCount > 0 && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: s.ratingAvg,
        ratingCount: s.ratingCount,
        bestRating: 5,
        worstRating: 1,
      },
    }),
  }
}

/** JSON para un `<script type="application/ld+json">`; `<` escapado para no cerrar la etiqueta. */
export function jsonLdScript(data: object): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

export function stationMetaDescription(s: StationDetailData): string {
  if (s.description) return s.description
  const country = countryName(s.countryCode)
  const params = { name: s.name, genre: genrePhrase(s.genre, 1), country }
  return country ? t('station.metaDescription', params) : t('station.metaDescriptionNoCountry', params)
}
