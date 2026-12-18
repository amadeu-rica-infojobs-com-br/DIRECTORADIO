import type { Metadata } from 'next'
import { messages, t, tn, type MessageKey } from '@/i18n'
import { countryName, countrySlug } from '@/lib/country'
import { GENRES, genreLabel, type Genre } from '@/lib/genres'
import {
  isComboListingIndexable,
  isCountryListingIndexable,
  isGenreListingIndexable,
  type ListingCounts,
} from './listings'

const MAX_PAGE = 10000

/** Número de página de `?pagina=N`; 1 si falta o no es válido. */
export function parseListingPage(v: string | string[] | undefined): number {
  const raw = Array.isArray(v) ? v[0] : v
  if (!raw || !/^\d+$/.test(raw)) return 1
  const n = Number(raw)
  return Number.isSafeInteger(n) && n >= 1 && n <= MAX_PAGE ? n : 1
}

export const parseGenreParam = (v: string): Genre | null =>
  (GENRES as readonly string[]).includes(v) ? (v as Genre) : null

/** `country` es el código ISO ('ES'). */
export function listingPath(country?: string, genre?: Genre): string {
  if (country) {
    const base = `/pais/${countrySlug(country)}`
    return genre ? `${base}/${genre}` : base
  }
  return `/genero/${genre}`
}

export function listingHref(country: string | undefined, genre: Genre | undefined, page: number): string {
  const path = listingPath(country, genre)
  return page > 1 ? `${path}?pagina=${page}` : path
}

export function listingTitle(country?: string, genre?: Genre): string {
  const name = country ? countryName(country) : ''
  if (!genre) return t('listing.titleCountry', { country: name })
  const head = t(`listing.head.${genre}` as const)
  return country ? t('listing.inCountry', { title: head, country: name }) : head
}

/** Frase de género en minúsculas ('de rock', 'religiosa'); en singular usa la forma propia si existe. */
export function genrePhrase(genre: Genre, count: number): string {
  if (count === 1) {
    const oneKey = `listing.ofOne.${genre}`
    if (oneKey in messages) return t(oneKey as MessageKey)
  }
  return t(`listing.of.${genre}` as const)
}

/** Título del bloque de enlaces a otros países; sin país actual no dice «otros». */
export function otherCountriesTitle(genre: Genre, country?: string): string {
  return t(country ? 'listing.otherCountries' : 'listing.countriesOfGenre', { genre: genreLabel(genre) })
}

export function listingSentence(count: number, country?: string, genre?: Genre): string {
  const parts: string[] = []
  if (genre) parts.push(genrePhrase(genre, count))
  if (country) parts.push(t('listing.ofCountry', { country: countryName(country) }))
  return tn('listing.sentence', count, { what: parts.join(' ') })
}

export function listingCount(counts: ListingCounts, country?: string, genre?: Genre): number {
  if (country && genre) return counts.byCountryGenre[country]?.[genre] ?? 0
  if (country) return counts.byCountry[country] ?? 0
  return genre ? (counts.byGenre[genre] ?? 0) : 0
}

export function isListingIndexable(counts: ListingCounts, country?: string, genre?: Genre): boolean {
  const n = listingCount(counts, country, genre)
  if (country && genre) return isComboListingIndexable(genre, n)
  if (country) return isCountryListingIndexable(n)
  return genre ? isGenreListingIndexable(genre) : false
}

export function listingMetadata(
  counts: ListingCounts,
  country: string | undefined,
  genre: Genre | undefined,
  page: number,
): Metadata {
  const count = listingCount(counts, country, genre)
  return {
    title: t('listing.metaTitle', { title: listingTitle(country, genre) }),
    description: listingSentence(count, country, genre),
    alternates: { canonical: listingHref(country, genre, page) },
    ...(isListingIndexable(counts, country, genre) ? {} : { robots: { index: false, follow: true } }),
  }
}
