import { unstable_cache } from 'next/cache'
import { getDb } from '@/db/client'
import { getIndexableStations, getListingCounts } from './listings'

/** Recuentos por país y género; 5 horas. */
export const getCachedListingCounts = unstable_cache(() => getListingCounts(getDb()), ['listing-counts'], {
  revalidate: 18000,
  tags: ['listing-counts'],
})

/** Fichas indexables para el sitemap; 5 horas. */
export const getCachedIndexableStations = unstable_cache(
  () => getIndexableStations(getDb()),
  ['indexable-stations'],
  { revalidate: 18000, tags: ['indexable-stations'] },
)
