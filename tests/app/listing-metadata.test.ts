// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ListingCounts } from '@/catalog/listings'

let counts: ListingCounts
vi.mock('@/catalog/listings-cached', () => ({ getCachedListingCounts: async () => counts }))

import { generateMetadata as genreMeta } from '@/app/genero/[genero]/page'
import { generateMetadata as countryMeta } from '@/app/pais/[pais]/page'
import { generateMetadata as comboMeta } from '@/app/pais/[pais]/[genero]/page'

const sp = (o: Record<string, string> = {}) => Promise.resolve(o)

beforeEach(() => {
  counts = {
    byGenre: { rock: 30, variada: 40 },
    byCountry: { ES: 6, PT: 5 },
    byCountryGenre: { ES: { rock: 6 }, PT: { rock: 5 } },
  }
})

describe('listing metadata', () => {
  it('indexes a combo with more than 5 stations', async () => {
    const m = await comboMeta({
      params: Promise.resolve({ pais: 'espana', genero: 'rock' }),
      searchParams: sp(),
    } as never)
    expect(m.robots).toBeUndefined()
    expect(m.alternates?.canonical).toBe('/pais/espana/rock')
    expect(m.title).toBe('Radio rock de España · DirectoRadio')
  })

  it('noindexes a combo with 5 stations', async () => {
    const m = await comboMeta({
      params: Promise.resolve({ pais: 'portugal', genero: 'rock' }),
      searchParams: sp(),
    } as never)
    expect(m.robots).toEqual({ index: false, follow: true })
  })

  it('noindexes a country page with 5 stations and indexes one with 6', async () => {
    const pt = await countryMeta({ params: Promise.resolve({ pais: 'portugal' }), searchParams: sp() } as never)
    expect(pt.robots).toEqual({ index: false, follow: true })
    const es = await countryMeta({ params: Promise.resolve({ pais: 'espana' }), searchParams: sp() } as never)
    expect(es.robots).toBeUndefined()
  })

  it('never indexes variada', async () => {
    const m = await genreMeta({ params: Promise.resolve({ genero: 'variada' }), searchParams: sp() } as never)
    expect(m.robots).toMatchObject({ index: false })
  })

  it('canonical keeps the page number', async () => {
    const m = await genreMeta({
      params: Promise.resolve({ genero: 'rock' }),
      searchParams: sp({ pagina: '2' }),
    } as never)
    expect(m.alternates?.canonical).toBe('/genero/rock?pagina=2')
    expect(m.robots).toBeUndefined()
  })
})
