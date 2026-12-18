import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getCachedFilterOptions } from '@/catalog/filter-options-cached'
import { listingHref, listingPath, listingSentence, listingTitle } from '@/catalog/listing-pages'
import { relatedCountriesForGenre, relatedGenresForCountry } from '@/catalog/listings'
import { getCachedListingCounts } from '@/catalog/listings-cached'
import { rankStations } from '@/catalog/search'
import { FilterBar } from '@/components/search/FilterBar'
import { Pagination } from '@/components/Pagination'
import { StationGrid } from '@/components/StationGrid'
import { getDb } from '@/db/client'
import { t } from '@/i18n'
import { countryName } from '@/lib/country'
import { genreLabel, type Genre } from '@/lib/genres'

const linkClass =
  'rounded-lg border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800'

function LinkBlock({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  if (links.length === 0) return null
  return (
    <section className="mt-10">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      <ul className="flex flex-wrap gap-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className={linkClass}>
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export async function ListingPage({
  country,
  genre,
  page,
}: {
  country?: string
  genre?: Genre
  page: number
}) {
  const [result, options, counts] = await Promise.all([
    rankStations(getDb(), { country, genre }, page, { clamp: false }),
    getCachedFilterOptions(),
    getCachedListingCounts(),
  ])
  if (result.total === 0 || page > result.pageCount) notFound()

  const genreLinks = country
    ? relatedGenresForCountry(counts, country, genre).map((g) => ({
        href: listingPath(country, g),
        label: genreLabel(g),
      }))
    : []
  const countryLinks = genre
    ? relatedCountriesForGenre(counts, genre, country).map((c) => ({
        href: listingPath(c, genre),
        label: countryName(c),
      }))
    : []

  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">{listingTitle(country, genre)}</h1>
      <p className="mb-6 text-neutral-600 dark:text-neutral-400">{listingSentence(result.total, country, genre)}</p>
      <FilterBar criteria={{ country, genre }} options={options} />
      <StationGrid stations={result.items} />
      <Pagination
        page={result.page}
        pageCount={result.pageCount}
        hrefForPage={(p) => listingHref(country, genre, p)}
      />
      {country && (
        <LinkBlock title={t('listing.otherGenres', { country: countryName(country) })} links={genreLinks} />
      )}
      {genre && (
        <>
          <LinkBlock title={t('listing.otherCountries', { genre: genreLabel(genre) })} links={countryLinks} />
          {countryLinks.length > 0 && (
            <p className="mt-3">
              <Link href="/paises" className="text-sm underline">
                {t('listing.seeAllCountries')}
              </Link>
            </p>
          )}
        </>
      )}
    </>
  )
}
