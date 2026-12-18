import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { listingHref, listingMetadata, parseListingPage } from '@/catalog/listing-pages'
import { getCachedListingCounts } from '@/catalog/listings-cached'
import { ListingPage } from '@/components/listing/ListingPage'
import { t } from '@/i18n'
import { resolveCountryParam } from '@/lib/country'

export const revalidate = 300

export async function generateMetadata({ params, searchParams }: PageProps<'/pais/[pais]'>): Promise<Metadata> {
  const country = resolveCountryParam((await params).pais)
  if (!country) return { title: t('notFound.title') }
  const page = parseListingPage((await searchParams).pagina)
  return listingMetadata(await getCachedListingCounts(), country.code, undefined, page)
}

export default async function CountryPage({ params, searchParams }: PageProps<'/pais/[pais]'>) {
  const country = resolveCountryParam((await params).pais)
  if (!country) notFound()
  const page = parseListingPage((await searchParams).pagina)
  if (!country.canonical) permanentRedirect(listingHref(country.code, undefined, page))
  return <ListingPage country={country.code} page={page} />
}
