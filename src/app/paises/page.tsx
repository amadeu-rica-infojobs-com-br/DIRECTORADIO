import type { Metadata } from 'next'
import Link from 'next/link'
import { listingPath } from '@/catalog/listing-pages'
import { getCachedListingCounts } from '@/catalog/listings-cached'
import { t } from '@/i18n'
import { countryName } from '@/lib/country'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: t('indexes.metaTitle', { title: t('indexes.countriesTitle') }),
  description: t('indexes.countriesMeta'),
  alternates: { canonical: '/paises' },
}

export default async function CountriesIndexPage() {
  const counts = await getCachedListingCounts()
  const countries = Object.entries(counts.byCountry)
    .map(([code, n]) => ({ code, n, name: countryName(code) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))
  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">{t('indexes.countriesTitle')}</h1>
      <p className="mb-6 text-neutral-600 dark:text-neutral-400">{t('indexes.countriesIntro')}</p>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {countries.map((c) => (
          <li key={c.code}>
            <Link
              href={listingPath(c.code)}
              className="flex items-center justify-between rounded-lg border border-neutral-300 px-3 py-2 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
            >
              <span>{c.name}</span>
              <span className="text-sm text-neutral-500">{c.n}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
