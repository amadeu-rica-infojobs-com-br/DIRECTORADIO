import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { cache } from 'react'
import { getStationBySlug } from '@/catalog/queries'
import { getSimilarStations } from '@/catalog/similar'
import { ratingsEnabled } from '@/ratings/config'
import { StationDetail } from '@/components/StationDetail'
import { getDb } from '@/db/client'
import { t } from '@/i18n'
import { toSafeLogoUrl } from '@/lib/logo'
import { stationMetaDescription } from '@/seo/station-jsonld'

export const revalidate = 300

// Una `openGraph` propia sustituye la imagen por convención de archivo de la raíz: sin logo seguro se
// referencia a mano la imagen por defecto del sitio (`src/app/opengraph-image.png`, servida en esta ruta).
const DEFAULT_OG_IMAGE = { url: '/opengraph-image.png', alt: t('site.title') }

const loadStation = cache((slug: string) => getStationBySlug(getDb(), slug))

export async function generateMetadata({ params }: PageProps<'/emisora/[slug]'>): Promise<Metadata> {
  const { slug } = await params
  const station = await loadStation(slug)
  if (!station) return { title: t('notFound.title') }
  const title = t('station.metaTitle', { name: station.name })
  const description = stationMetaDescription(station)
  const logo = toSafeLogoUrl(station.logoUrl)
  const canonical = `/emisora/${station.slug}`
  return {
    title,
    description,
    alternates: { canonical },
    ...(!station.indexable && { robots: { index: false, follow: true } }),
    openGraph: {
      type: 'website',
      title,
      description,
      url: canonical,
      images: logo ? [logo] : [DEFAULT_OG_IMAGE],
    },
  }
}

export default async function StationPage({ params }: PageProps<'/emisora/[slug]'>) {
  const { slug } = await params
  const station = await loadStation(slug)
  if (!station) notFound()
  const similar = await getSimilarStations(getDb(), station.id)
  return <StationDetail station={station} similar={similar} ratingsEnabled={ratingsEnabled()} />
}
