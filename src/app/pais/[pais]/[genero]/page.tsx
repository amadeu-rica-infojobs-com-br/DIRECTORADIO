import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { listingHref, listingMetadata, parseGenreParam, parseListingPage } from '@/catalog/listing-pages'
import { getCachedListingCounts } from '@/catalog/listings-cached'
import { ListingPage } from '@/components/listing/ListingPage'
import { t } from '@/i18n'
import { resolveCountryParam } from '@/lib/country'

export const revalidate = 300

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<'/pais/[pais]/[genero]'>): Promise<Metadata> {
  const { pais, genero } = await params
  const country = resolveCountryParam(pais)
  const genre = parseGenreParam(genero)
  if (!country || !genre) return { title: t('notFound.title') }
  const page = parseListingPage((await searchParams).pagina)
  return listingMetadata(await getCachedListingCounts(), country.code, genre, page)
}

export default async function CountryGenrePage({ params, searchParams }: PageProps<'/pais/[pais]/[genero]'>) {
  const { pais, genero } = await params
  const country = resolveCountryParam(pais)
  const genre = parseGenreParam(genero)
  if (!country || !genre) notFound()
  const page = parseListingPage((await searchParams).pagina)
  if (!country.canonical) permanentRedirect(listingHref(country.code, genre, page))
  return <ListingPage country={country.code} genre={genre} page={page} />
}
