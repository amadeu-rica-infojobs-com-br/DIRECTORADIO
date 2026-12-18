import { describe, expect, it } from 'vitest'
import type { ListingCounts } from '@/catalog/listings'
import { sitemapEntries } from '@/seo/sitemap-entries'

const base = 'https://directoradio.com'
const counts: ListingCounts = {
  byGenre: { pop: 4, rock: 10, variada: 20, jazz: 1 },
  byCountry: { ES: 9, FR: 3 },
  byCountryGenre: { ES: { rock: 7, pop: 2, variada: 8 }, FR: { rock: 3 } },
}
const stations = [{ slug: 'cadena-ser', updatedAt: '2026-01-02T03:04:05.000Z' }]

describe('sitemapEntries', () => {
  const urls = sitemapEntries(counts, stations, base).map((e) => e.url)

  it('includes the static pages', () => {
    for (const p of ['/', '/generos', '/paises', '/aviso-legal', '/privacidad', '/politica-de-cookies'])
      expect(urls).toContain(p === '/' ? `${base}/` : `${base}${p}`)
  })

  it('includes 12 genre pages, never variada', () => {
    const genres = urls.filter((u) => u.startsWith(`${base}/genero/`))
    expect(genres).toHaveLength(12)
    expect(urls).not.toContain(`${base}/genero/variada`)
  })

  it('includes indexable countries and combos only', () => {
    expect(urls).toContain(`${base}/pais/espana`)
    expect(urls).toContain(`${base}/pais/espana/rock`)
    expect(urls).not.toContain(`${base}/pais/espana/pop`)
    expect(urls).not.toContain(`${base}/pais/espana/variada`)
    expect(urls.some((u) => u.includes('/pais/francia'))).toBe(false)
  })

  it('excludes search and paginated urls', () => {
    expect(urls.some((u) => u.includes('/buscar') || u.includes('pagina'))).toBe(false)
  })

  it('includes stations with lastModified', () => {
    const e = sitemapEntries(counts, stations, base).find((x) => x.url === `${base}/emisora/cadena-ser`)
    expect(e?.lastModified).toEqual(new Date('2026-01-02T03:04:05.000Z'))
  })
})
