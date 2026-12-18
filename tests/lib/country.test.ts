// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  countryName,
  flagEmoji,
  countrySlug,
  countryCodeFromSlug,
  resolveCountryParam,
} from '@/lib/country'

describe('country helpers', () => {
  it('returns the Spanish name for a country code', () => {
    expect(countryName('ES')).toBe('España')
  })

  it('returns empty string for null', () => {
    expect(countryName(null)).toBe('')
  })

  it('builds the flag emoji from a country code', () => {
    expect(flagEmoji('ES')).toBe('🇪🇸')
  })

  it('returns empty flag for null', () => {
    expect(flagEmoji(null)).toBe('')
  })
})

describe('country slugs', () => {
  const pairs: string[] = []
  for (const a of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    for (const b of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
      if (countrySlug(a + b)) pairs.push(a + b)
    }
  }

  it('builds Spanish slugs', () => {
    expect(countrySlug('ES')).toBe('espana')
    expect(countrySlug('GB')).toBe('reino-unido')
    expect(countrySlug('US')).toBe('estados-unidos')
    expect(countrySlug(null)).toBe('')
    expect(countrySlug('ZZ')).toBe('')
  })

  it('maps canonical slugs back to codes', () => {
    expect(countryCodeFromSlug('espana')).toBe('ES')
    expect(countryCodeFromSlug('narnia')).toBeNull()
  })

  it('has unique, round-trippable slugs that are never 2 chars long', () => {
    expect(pairs.length).toBeGreaterThan(200)
    expect(countrySlug('UK')).toBe('')
    const slugs = pairs.map((c) => countrySlug(c))
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const c of pairs) {
      const s = countrySlug(c)
      expect(s.length).not.toBe(2)
      expect(countryCodeFromSlug(s)).toBe(c)
    }
  })

  it('resolves param variants', () => {
    expect(resolveCountryParam('espana')).toEqual({ code: 'ES', canonical: true })
    expect(resolveCountryParam('España')).toEqual({ code: 'ES', canonical: false })
    expect(resolveCountryParam('ESPANA')).toEqual({ code: 'ES', canonical: false })
    expect(resolveCountryParam('espa%C3%B1a')).toEqual({ code: 'ES', canonical: false })
    expect(resolveCountryParam('es')).toEqual({ code: 'ES', canonical: false })
    expect(resolveCountryParam('ES')).toEqual({ code: 'ES', canonical: false })
    expect(resolveCountryParam('narnia')).toBeNull()
    expect(resolveCountryParam('uk')).toEqual({ code: 'GB', canonical: false })
    expect(resolveCountryParam('zz')).toBeNull()
    expect(resolveCountryParam('%E0%A4%A')).toBeNull()
  })

  it('never resolves to a code without a slug', () => {
    const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    for (const a of L) {
      for (const b of L) {
        const r = resolveCountryParam(a + b)
        if (r) expect(countrySlug(r.code)).not.toBe('')
      }
    }
  })
})
