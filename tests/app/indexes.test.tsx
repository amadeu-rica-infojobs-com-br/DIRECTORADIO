import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/catalog/listings-cached', () => ({
  getCachedListingCounts: async () => ({
    byGenre: { rock: 12, pop: 3 },
    byCountry: { ES: 9, AR: 4, FR: 2 },
    byCountryGenre: {},
  }),
}))

import GenresIndex, { metadata as genresMetadata } from '@/app/generos/page'
import CountriesIndex, { metadata as countriesMetadata } from '@/app/paises/page'

describe('index pages', () => {
  it('titles carry the site suffix', () => {
    expect(genresMetadata.title).toBe('Géneros de radio · DirectoRadio')
    expect(countriesMetadata.title).toBe('Radios por país · DirectoRadio')
  })

  it('lists the 13 genres with their count and link', async () => {
    render(await GenresIndex())
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(13)
    const rock = screen.getByRole('link', { name: /Rock/ })
    expect(rock).toHaveAttribute('href', '/genero/rock')
    expect(within(rock).getByText('12')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Variada/ })).toHaveAttribute('href', '/genero/variada')
    expect(within(screen.getByRole('link', { name: /Jazz/ })).getByText('0')).toBeInTheDocument()
  })

  it('lists countries alphabetically with count and link', async () => {
    render(await CountriesIndex())
    const links = screen.getAllByRole('link')
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['/pais/argentina', '/pais/espana', '/pais/francia'])
    expect(within(links[1]).getByText('9')).toBeInTheDocument()
  })
})
