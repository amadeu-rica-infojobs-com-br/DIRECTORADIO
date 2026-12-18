// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

const rank = vi.fn()
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NOT_FOUND')
  },
  permanentRedirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`)
  },
}))
vi.mock('@/catalog/search', () => ({ rankStations: (...a: unknown[]) => rank(...a) }))
vi.mock('@/catalog/filter-options-cached', () => ({
  getCachedFilterOptions: async () => ({ countries: [], languages: [], genres: [] }),
}))
vi.mock('@/catalog/listings-cached', () => ({
  getCachedListingCounts: async () => ({ byGenre: {}, byCountry: {}, byCountryGenre: {} }),
}))
vi.mock('@/db/client', () => ({ getDb: () => ({}) }))

import GenrePage from '@/app/genero/[genero]/page'
import CountryPage from '@/app/pais/[pais]/page'
import ComboPage from '@/app/pais/[pais]/[genero]/page'

const sp = (o: Record<string, string> = {}) => Promise.resolve(o)
const result = (total: number, pageCount: number, page = 1) => ({ items: [], total, page, pageCount })

beforeEach(() => rank.mockReset())

describe('listing pages', () => {
  it('404s an unknown genre or country', async () => {
    await expect(GenrePage({ params: Promise.resolve({ genero: 'nope' }), searchParams: sp() } as never)).rejects.toThrow('NOT_FOUND')
    await expect(CountryPage({ params: Promise.resolve({ pais: 'narnia' }), searchParams: sp() } as never)).rejects.toThrow('NOT_FOUND')
    await expect(
      ComboPage({ params: Promise.resolve({ pais: 'espana', genero: 'nope' }), searchParams: sp() } as never),
    ).rejects.toThrow('NOT_FOUND')
    await expect(
      ComboPage({ params: Promise.resolve({ pais: 'narnia', genero: 'rock' }), searchParams: sp() } as never),
    ).rejects.toThrow('NOT_FOUND')
    expect(rank).not.toHaveBeenCalled()
  })

  it('404s with no stations', async () => {
    rank.mockResolvedValue(result(0, 1))
    const el = await GenrePage({ params: Promise.resolve({ genero: 'rock' }), searchParams: sp() } as never)
    await expect((el.type as (p: unknown) => Promise<unknown>)(el.props)).rejects.toThrow('NOT_FOUND')
  })

  it('404s a page beyond the last one', async () => {
    rank.mockResolvedValue(result(60, 2))
    const el = await CountryPage({ params: Promise.resolve({ pais: 'espana' }), searchParams: sp({ pagina: '3' }) } as never)
    await expect((el.type as (p: unknown) => Promise<unknown>)(el.props)).rejects.toThrow('NOT_FOUND')
    expect(rank).toHaveBeenCalledWith({}, { country: 'ES', genre: undefined }, 3, { clamp: false })
  })

  it('redirects non-canonical country params keeping ?pagina', async () => {
    await expect(
      CountryPage({ params: Promise.resolve({ pais: 'ES' }), searchParams: sp({ pagina: '3' }) } as never),
    ).rejects.toThrow('REDIRECT:/pais/espana?pagina=3')
    await expect(
      ComboPage({ params: Promise.resolve({ pais: 'es', genero: 'rock' }), searchParams: sp() } as never),
    ).rejects.toThrow('REDIRECT:/pais/espana/rock')
    expect(rank).not.toHaveBeenCalled()
  })
})
