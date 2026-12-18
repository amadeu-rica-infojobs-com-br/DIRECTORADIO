// @vitest-environment node
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { sql } from 'drizzle-orm'
import { HEALTH_HIDE_THRESHOLD, INDEX_MIN_POPULARITY } from '@/catalog/constants'
import { indexableSql, isStationIndexable, type IndexableInput } from '@/catalog/indexable'
import { stations } from '@/db/schema'
import { createTestDb } from '../helpers/db'

const base: IndexableInput = {
  status: 'activa',
  healthConsecutiveFailures: 0,
  countryCode: 'FR',
  logoUrl: 'https://logo.example/a.png',
  rbClickCount: 0,
  playCount: 0,
}

const cases: [string, IndexableInput, boolean][] = [
  ['Spanish without logo and popularity 0', { ...base, countryCode: 'ES', logoUrl: null }, true],
  ['Spanish with 3 consecutive failures', { ...base, countryCode: 'ES', healthConsecutiveFailures: HEALTH_HIDE_THRESHOLD }, false],
  ['Spanish deactivated', { ...base, countryCode: 'ES', status: 'desactivada' }, false],
  ['foreign with logo at the popularity threshold', { ...base, rbClickCount: INDEX_MIN_POPULARITY }, true],
  ['foreign with logo one below the threshold', { ...base, rbClickCount: INDEX_MIN_POPULARITY - 1 }, false],
  ['foreign popular with empty logo', { ...base, logoUrl: '', rbClickCount: INDEX_MIN_POPULARITY * 10 }, false],
  ['foreign popular with null logo', { ...base, logoUrl: null, rbClickCount: INDEX_MIN_POPULARITY * 10 }, false],
  ['no country, logo and high popularity', { ...base, countryCode: null, rbClickCount: INDEX_MIN_POPULARITY * 10 }, true],
  ['no country, no logo, high popularity', { ...base, countryCode: null, logoUrl: null, rbClickCount: INDEX_MIN_POPULARITY * 10 }, false],
  [
    'popularity split between clicks and plays',
    { ...base, rbClickCount: 10, playCount: INDEX_MIN_POPULARITY - 10 },
    true,
  ],
  ['null counters count as zero', { ...base, rbClickCount: null, playCount: null }, false],
  ['foreign with failures below the threshold', { ...base, healthConsecutiveFailures: HEALTH_HIDE_THRESHOLD - 1, playCount: INDEX_MIN_POPULARITY }, true],
]

describe('isStationIndexable', () => {
  it.each(cases)('%s', (_name, input, expected) => {
    expect(isStationIndexable(input)).toBe(expected)
  })
})

describe('indexableSql', () => {
  let ctx: Awaited<ReturnType<typeof createTestDb>>

  beforeEach(async () => {
    ctx ??= await createTestDb()
    await ctx.reset()
  })

  afterAll(async () => {
    await ctx?.close()
  })

  it('selects exactly the stations that isStationIndexable accepts', async () => {
    await ctx.db.insert(stations).values(
      cases.map(([, i], n) => ({
        slug: `c-${n}`,
        name: `Case ${n}`,
        streamUrl: `http://stream.example/${n}`,
        source: 'test',
        externalId: `e-${n}`,
        status: i.status as 'activa' | 'desactivada',
        healthConsecutiveFailures: i.healthConsecutiveFailures,
        countryCode: i.countryCode,
        logoUrl: i.logoUrl,
        rbClickCount: i.rbClickCount,
        playCount: i.playCount,
      })),
    )
    const rows = await ctx.db.execute<{ slug: string }>(sql`SELECT slug FROM stations s WHERE ${indexableSql('s')}`)
    const expected = cases.flatMap(([, , ok], n) => (ok ? [`c-${n}`] : []))
    expect(Array.from(rows, (r) => r.slug).sort()).toEqual(expected.sort())
  })
})
