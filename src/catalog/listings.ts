import { sql } from 'drizzle-orm'
import type { Db } from '@/db/client'
import { countrySlug } from '@/lib/country'
import { GENRES, type Genre } from '@/lib/genres'
import { indexableSql } from './indexable'
import { visibleSql } from './search'

/** Un listado de país o de país y género se indexa solo con más de este número de emisoras visibles. */
export const LISTING_MIN_STATIONS = 5

export type ListingCounts = {
  byGenre: Partial<Record<Genre, number>>
  byCountry: Record<string, number>
  byCountryGenre: Record<string, Partial<Record<Genre, number>>>
}

export const isGenreListingIndexable = (genre: Genre): boolean => genre !== 'variada'

export const isCountryListingIndexable = (count: number): boolean => count > LISTING_MIN_STATIONS

export const isComboListingIndexable = (genre: Genre, count: number): boolean =>
  genre !== 'variada' && count > LISTING_MIN_STATIONS

/** Emisoras visibles por país y género, en una sola consulta agrupada. */
export async function getListingCounts(db: Db): Promise<ListingCounts> {
  const rows = await db.execute<{ country_code: string | null; genre: Genre; n: number }>(
    sql`SELECT s.country_code, s.genre::text AS genre, count(*)::int AS n
        FROM stations s WHERE ${visibleSql('s')} GROUP BY 1, 2`,
  )
  const counts: ListingCounts = { byGenre: {}, byCountry: {}, byCountryGenre: {} }
  for (const r of rows) {
    counts.byGenre[r.genre] = (counts.byGenre[r.genre] ?? 0) + r.n
    const code = r.country_code?.toUpperCase()
    if (!code || !countrySlug(code)) continue
    counts.byCountry[code] = (counts.byCountry[code] ?? 0) + r.n
    const perGenre = (counts.byCountryGenre[code] ??= {})
    perGenre[r.genre] = (perGenre[r.genre] ?? 0) + r.n
  }
  return counts
}

/** Fichas indexables para el sitemap; `updatedAt` en ISO para que `unstable_cache` lo serialice. */
export async function getIndexableStations(db: Db): Promise<{ slug: string; updatedAt: string }[]> {
  const rows = await db.execute<{ slug: string; updated_at: Date | string }>(
    sql`SELECT s.slug, coalesce(s.updated_at, s.created_at, now()) AS updated_at
        FROM stations s WHERE ${indexableSql('s')} ORDER BY s.slug`,
  )
  return Array.from(rows, (r) => ({ slug: r.slug, updatedAt: new Date(r.updated_at).toISOString() }))
}

/** Géneros con combinación indexable en el país, de más a menos emisoras (empates por orden de GENRES). */
export function relatedGenresForCountry(counts: ListingCounts, code: string, exclude?: Genre): Genre[] {
  const perGenre = counts.byCountryGenre[code] ?? {}
  return GENRES.filter((g) => g !== exclude && isComboListingIndexable(g, perGenre[g] ?? 0)).sort(
    (a, b) => (perGenre[b] ?? 0) - (perGenre[a] ?? 0) || GENRES.indexOf(a) - GENRES.indexOf(b),
  )
}

/** Países con combinación indexable para el género, de más a menos emisoras (empates por código). */
export function relatedCountriesForGenre(
  counts: ListingCounts,
  genre: Genre,
  exclude?: string,
  limit = 20,
): string[] {
  return Object.entries(counts.byCountryGenre)
    .map(([code, perGenre]) => [code, perGenre[genre] ?? 0] as const)
    .filter(([code, n]) => code !== exclude && isComboListingIndexable(genre, n))
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, limit)
    .map(([code]) => code)
}
