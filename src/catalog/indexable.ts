import { sql, type SQL } from 'drizzle-orm'
import { HEALTH_HIDE_THRESHOLD, INDEX_MIN_POPULARITY } from './constants'
import { visibleSql } from './search'

export type IndexableInput = {
  status: string
  healthConsecutiveFailures: number | null
  countryCode: string | null
  logoUrl: string | null
  rbClickCount: number | null
  playCount: number | null
}

/** Ficha indexable: visible y (española, o con logo y popularidad suficiente). Espejo de `indexableSql`. */
export function isStationIndexable(s: IndexableInput): boolean {
  const visible = s.status === 'activa' && (s.healthConsecutiveFailures ?? 0) < HEALTH_HIDE_THRESHOLD
  if (!visible) return false
  if (s.countryCode === 'ES') return true
  const popularity = (s.rbClickCount ?? 0) + (s.playCount ?? 0)
  return !!s.logoUrl && popularity >= INDEX_MIN_POPULARITY
}

/** Misma regla que `isStationIndexable`, como condición SQL sobre la tabla `stations` con el alias dado. */
export const indexableSql = (alias: string): SQL =>
  sql`${visibleSql(alias)} AND (${sql.raw(
    `${alias}.country_code = 'ES' OR (coalesce(${alias}.logo_url, '') <> '' AND coalesce(${alias}.rb_click_count, 0) + coalesce(${alias}.play_count, 0) >= ${INDEX_MIN_POPULARITY})`,
  )})`
