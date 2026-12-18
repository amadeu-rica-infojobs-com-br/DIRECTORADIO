import { describe, expect, it } from 'vitest'
import robots from '@/app/robots'

describe('robots', () => {
  it('allows crawling except api and ratings, and points to the sitemap', () => {
    expect(robots()).toEqual({
      rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/valoraciones/'] },
      sitemap: 'https://directoradio.com/sitemap.xml',
    })
  })
})
