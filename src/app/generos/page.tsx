import type { Metadata } from 'next'
import Link from 'next/link'
import { listingPath } from '@/catalog/listing-pages'
import { getCachedListingCounts } from '@/catalog/listings-cached'
import { t } from '@/i18n'
import { GENRES, genreLabel } from '@/lib/genres'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: t('indexes.metaTitle', { title: t('indexes.genresTitle') }),
  description: t('indexes.genresMeta'),
  alternates: { canonical: '/generos' },
}

export default async function GenresIndexPage() {
  const counts = await getCachedListingCounts()
  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">{t('indexes.genresTitle')}</h1>
      <p className="mb-6 text-neutral-600 dark:text-neutral-400">{t('indexes.genresIntro')}</p>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {GENRES.map((g) => (
          <li key={g}>
            <Link
              href={listingPath(undefined, g)}
              className="flex items-center justify-between rounded-lg border border-neutral-300 px-3 py-2 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
            >
              <span>{genreLabel(g)}</span>
              <span className="text-sm text-neutral-500">{counts.byGenre[g] ?? 0}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
