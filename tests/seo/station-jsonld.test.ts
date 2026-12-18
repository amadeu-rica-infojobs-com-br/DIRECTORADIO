import { describe, expect, it } from 'vitest'
import type { StationDetailData } from '@/catalog/queries'
import { jsonLdScript, stationJsonLd, stationMetaDescription } from '@/seo/station-jsonld'

const BASE: StationDetailData = {
  id: 'aaaaaaaa-0000-4000-8000-000000000001',
  slug: 'radio-a',
  name: 'Radio A',
  logoUrl: 'http://cdn.example/logo.png',
  countryCode: 'ES',
  genre: 'rock',
  ratingAvg: 4.5,
  ratingCount: 2,
  description: null,
  streamUrl: 'https://cdn.example/a',
  homepageUrl: 'https://radio-a.example',
  languages: [],
  languageCodes: ['es', 'ca'],
  tags: [],
  playCount: 0,
  isHealthHidden: false,
  indexable: true,
  updatedAt: null,
}
const URL_ = 'https://directoradio.com/emisora/radio-a'

describe('stationJsonLd', () => {
  it('builds a full RadioStation', () => {
    expect(stationJsonLd(BASE, URL_)).toEqual({
      '@context': 'https://schema.org',
      '@type': 'RadioStation',
      name: 'Radio A',
      url: URL_,
      logo: 'https://cdn.example/logo.png',
      image: 'https://cdn.example/logo.png',
      sameAs: ['https://radio-a.example'],
      address: { '@type': 'PostalAddress', addressCountry: 'ES' },
      knowsLanguage: ['es', 'ca'],
      keywords: 'Rock',
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: 4.5,
        ratingCount: 2,
        bestRating: 5,
        worstRating: 1,
      },
    })
  })

  it('omits sameAs for a homepage that is not an http(s) URL', () => {
    for (const homepageUrl of ['no es una url', 'javascript:alert(1)', 'ftp://x.example']) {
      expect(stationJsonLd({ ...BASE, homepageUrl }, URL_)).not.toHaveProperty('sameAs')
    }
  })

  it('omits optional fields', () => {
    const ld = stationJsonLd(
      { ...BASE, logoUrl: 'ftp://x', homepageUrl: null, countryCode: null, ratingCount: 0, languageCodes: [] },
      URL_,
    )
    expect(ld).not.toHaveProperty('logo')
    expect(ld).not.toHaveProperty('image')
    expect(ld).not.toHaveProperty('sameAs')
    expect(ld).not.toHaveProperty('address')
    expect(ld).not.toHaveProperty('aggregateRating')
    expect(ld).not.toHaveProperty('knowsLanguage')
  })
})

describe('stationJsonLd unnamed country', () => {
  it('omits address for a code without country name', () => {
    expect(stationJsonLd({ ...BASE, countryCode: 'ZZ' }, URL_)).not.toHaveProperty('address')
  })
})

describe('jsonLdScript', () => {
  it('escapes < so the tag cannot be closed', () => {
    const out = jsonLdScript({ name: '</script><b>' })
    expect(out).not.toContain('</script>')
    expect(out).not.toContain('<')
    expect(JSON.parse(out)).toEqual({ name: '</script><b>' })
  })
})

describe('stationMetaDescription', () => {
  it('uses the description when present', () => {
    expect(stationMetaDescription({ ...BASE, description: 'Hola' })).toBe('Hola')
  })
  it('falls back to a generated sentence', () => {
    expect(stationMetaDescription(BASE)).toBe('Escucha Radio A en directo: radio de rock de España')
    expect(stationMetaDescription({ ...BASE, genre: 'noticias' })).toBe(
      'Escucha Radio A en directo: radio de noticias de España',
    )
    expect(stationMetaDescription({ ...BASE, genre: 'religiosa' })).toBe(
      'Escucha Radio A en directo: radio religiosa de España',
    )
  })
  it('drops the country when missing', () => {
    expect(stationMetaDescription({ ...BASE, countryCode: null })).toBe('Escucha Radio A en directo: radio de rock')
  })
})
