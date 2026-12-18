import { describe, expect, it } from 'vitest'
import { listingHref, listingPath, listingSentence, listingTitle, otherCountriesTitle, parseListingPage } from '@/catalog/listing-pages'

describe('parseListingPage', () => {
  it('falls back to 1 for invalid values', () => {
    expect(parseListingPage('abc')).toBe(1)
    expect(parseListingPage('0')).toBe(1)
    expect(parseListingPage(undefined)).toBe(1)
    expect(parseListingPage('3')).toBe(3)
    expect(parseListingPage(['2', '5'])).toBe(2)
  })
})

describe('listing paths', () => {
  it('builds the three kinds of path', () => {
    expect(listingPath(undefined, 'rock')).toBe('/genero/rock')
    expect(listingPath('ES')).toBe('/pais/espana')
    expect(listingPath('ES', 'rock')).toBe('/pais/espana/rock')
  })
  it('adds ?pagina only after the first page', () => {
    expect(listingHref('ES', 'rock', 1)).toBe('/pais/espana/rock')
    expect(listingHref(undefined, 'rock', 2)).toBe('/genero/rock?pagina=2')
  })
})

describe('listing texts', () => {
  it('titles', () => {
    expect(listingTitle('ES', 'rock')).toBe('Radio rock de España')
    expect(listingTitle(undefined, 'noticias')).toBe('Radio de noticias')
    expect(listingTitle('ES')).toBe('Emisoras de radio de España')
    expect(listingTitle('ES', 'noticias')).toBe('Radio de noticias de España')
  })
  it('sentences', () => {
    expect(listingSentence(47, 'ES', 'rock')).toBe(
      '47 emisoras de rock de España para escuchar en directo, gratis y sin descargas.',
    )
    expect(listingSentence(1, 'ES', 'rock')).toBe(
      '1 emisora de rock de España para escuchar en directo, gratis y sin descargas.',
    )
    expect(listingSentence(8, undefined, 'jazz')).toBe(
      '8 emisoras de jazz para escuchar en directo, gratis y sin descargas.',
    )
    expect(listingSentence(8, 'PT')).toBe('8 emisoras de Portugal para escuchar en directo, gratis y sin descargas.')
  })
  it('agrees the genre adjective with a count of 1', () => {
    expect(listingSentence(1, 'AD', 'religiosa')).toBe(
      '1 emisora religiosa de Andorra para escuchar en directo, gratis y sin descargas.',
    )
    expect(listingSentence(1, undefined, 'generalista')).toBe(
      '1 emisora generalista para escuchar en directo, gratis y sin descargas.',
    )
    expect(listingSentence(1, 'ES', 'variada')).toBe(
      '1 emisora variada de España para escuchar en directo, gratis y sin descargas.',
    )
    expect(listingSentence(3, 'AD', 'religiosa')).toBe(
      '3 emisoras religiosas de Andorra para escuchar en directo, gratis y sin descargas.',
    )
  })
  it('titles the "other countries" block', () => {
    expect(otherCountriesTitle('rock', undefined)).toBe('Rock por países')
    expect(otherCountriesTitle('rock', 'ES')).toBe('Rock en otros países')
  })
})
