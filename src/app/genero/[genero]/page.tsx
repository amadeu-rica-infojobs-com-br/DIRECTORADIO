import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { listingMetadata, parseGenreParam, parseListingPage } from '@/catalog/listing-pages'
import { getCachedListingCounts } from '@/catalog/listings-cached'
import { ListingPage } from '@/components/listing/ListingPage'
import { t } from '@/i18n'

export const revalidate = 300

export async function generateMetadata({ params, searchParams }: PageProps<'/genero/[genero]'>): Promise<Metadata> {
  const genre = parseGenreParam((await params).genero)
  if (!genre) return { title: t('notFound.title') }
  const page = parseListingPage((await searchParams).pagina)
  return listingMetadata(await getCachedListingCounts(), undefined, genre, page)
}

export default async function GenrePage({ params, searchParams }: PageProps<'/genero/[genero]'>) {
  const genre = parseGenreParam((await params).genero)
  if (!genre) notFound()
  return <ListingPage genre={genre} page={parseListingPage((await searchParams).pagina)} />
}
