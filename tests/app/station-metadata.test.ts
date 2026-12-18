// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { StationDetailData } from '@/catalog/queries'

let station: StationDetailData | null
vi.mock('@/catalog/queries', () => ({ getStationBySlug: async () => station }))
vi.mock('@/db/client', () => ({ getDb: () => ({}) }))

import { generateMetadata } from '@/app/emisora/[slug]/page'

const BASE: StationDetailData = {
  id: 'x',
  slug: 'radio-a',
  name: 'Radio A',
  logoUrl: 'http://cdn.example/logo.png',
  countryCode: 'ES',
  genre: 'rock',
  ratingAvg: 0,
  ratingCount: 0,
  description: null,
  streamUrl: 'https://cdn.example/a',
  homepageUrl: null,
  languages: [],
  languageCodes: [],
  tags: [],
  playCount: 0,
  isHealthHidden: false,
  indexable: true,
  updatedAt: null,
}
const meta = () => generateMetadata({ params: Promise.resolve({ slug: 'radio-a' }) } as never)

beforeEach(() => {
  station = BASE
})

describe('station metadata', () => {
  it('has no robots when indexable and a canonical', async () => {
    const m = await meta()
    expect(m.robots).toBeUndefined()
    expect(m.alternates?.canonical).toBe('/emisora/radio-a')
    expect(m.openGraph?.images).toEqual(['https://cdn.example/logo.png'])
  })
  it('noindexes non-indexable stations', async () => {
    station = { ...BASE, indexable: false }
    expect((await meta()).robots).toEqual({ index: false, follow: true })
  })
  it('falls back to the site default og image without a safe logo', async () => {
    station = { ...BASE, logoUrl: null }
    const m = await meta()
    expect(m.openGraph?.images).toEqual([expect.objectContaining({ url: '/opengraph-image.png' })])
  })
})
