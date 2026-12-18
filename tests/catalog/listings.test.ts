// @vitest-environment node
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import {
  getIndexableStations,
  getListingCounts,
  isComboListingIndexable,
  isCountryListingIndexable,
  isGenreListingIndexable,
  relatedCountriesForGenre,
  relatedGenresForCountry,
  type ListingCounts,
} from '@/catalog/listings'
import { stations } from '@/db/schema'
import { createTestDb } from '../helpers/db'

describe('listing rules', () => {
  it('country listings need more than 5 stations', () => {
    expect(isCountryListingIndexable(5)).toBe(false)
    expect(isCountryListingIndexable(6)).toBe(true)
  })
  it('combos never index variada', () => {
    expect(isComboListingIndexable('variada', 50)).toBe(false)
    expect(isComboListingIndexable('rock', 6)).toBe(true)
    expect(isComboListingIndexable('rock', 5)).toBe(false)
  })
  it('genre pages index except variada', () => {
    expect(isGenreListingIndexable('variada')).toBe(false)
    expect(isGenreListingIndexable('rock')).toBe(true)
  })
})

describe('related links ordering', () => {
  const counts: ListingCounts = {
    byGenre: {},
    byCountry: {},
    byCountryGenre: {
      ES: { pop: 8, rock: 8, jazz: 20, variada: 99, clasica: 3 },
      FR: { rock: 8 },
      AR: { rock: 8 },
      MX: { rock: 30 },
    },
  }
  it('sorts genres by count desc, ties by GENRES order, excludes', () => {
    expect(relatedGenresForCountry(counts, 'ES')).toEqual(['jazz', 'pop', 'rock'])
    expect(relatedGenresForCountry(counts, 'ES', 'jazz')).toEqual(['pop', 'rock'])
  })
  it('sorts countries by count desc, ties by code, excludes, limits', () => {
    expect(relatedCountriesForGenre(counts, 'rock')).toEqual(['MX', 'AR', 'ES', 'FR'])
    expect(relatedCountriesForGenre(counts, 'rock', 'MX')).toEqual(['AR', 'ES', 'FR'])
    expect(relatedCountriesForGenre(counts, 'rock', undefined, 2)).toEqual(['MX', 'AR'])
  })
})

describe('listing counts (db)', () => {
  let ctx: Awaited<ReturnType<typeof createTestDb>>
  beforeEach(async () => {
    ctx ??= await createTestDb()
    await ctx.reset()
  })
  afterAll(async () => {
    await ctx?.close()
  })

  let n = 0
  const st = (extra: Partial<typeof stations.$inferInsert> = {}) => {
    n++
    return {
      slug: `l-${n}`,
      name: `L ${n}`,
      streamUrl: `http://stream.example/${n}`,
      source: 'test',
      externalId: `le-${n}`,
      ...extra,
    }
  }

  async function seed() {
    await ctx.db.insert(stations).values([
      ...Array.from({ length: 7 }, () => st({ countryCode: 'ES', genre: 'rock' })),
      st({ countryCode: 'ES', genre: 'rock', healthConsecutiveFailures: 3 }),
      st({ countryCode: 'ES', genre: 'pop' }),
      st({ countryCode: 'ES', genre: 'pop' }),
      st({ countryCode: null, genre: 'rock' }),
      st({ countryCode: 'ZZ', genre: 'rock' }),
    ])
  }

  it('counts visible stations and drops unnamed countries', async () => {
    await seed()
    const c = await getListingCounts(ctx.db)
    expect(c.byCountryGenre.ES.rock).toBe(7)
    expect(c.byCountry.ES).toBe(9)
    expect(c.byGenre.rock).toBe(9)
    expect(c.byCountry).not.toHaveProperty('ZZ')
    expect(c.byCountry).not.toHaveProperty('null')
    expect(c.byCountryGenre).not.toHaveProperty('ZZ')
    expect(relatedGenresForCountry(c, 'ES')).toEqual(['rock'])
    expect(relatedCountriesForGenre(c, 'rock')).toEqual(['ES'])
  })

  it('lists indexable stations with ISO updatedAt', async () => {
    await seed()
    const list = await getIndexableStations(ctx.db)
    expect(list).toHaveLength(9)
    expect(Number.isNaN(Date.parse(list[0].updatedAt))).toBe(false)
    expect(typeof list[0].slug).toBe('string')
  })
})
