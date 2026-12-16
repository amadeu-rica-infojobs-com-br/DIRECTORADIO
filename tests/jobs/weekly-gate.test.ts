// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { shouldRunToday } from '@/jobs/weekly-gate'

describe('shouldRunToday', () => {
  it('runs on Monday in Madrid', () => {
    expect(shouldRunToday(new Date('2026-12-21T10:00:00Z'), [])).toBe(true)
  })

  it('skips the other days', () => {
    expect(shouldRunToday(new Date('2026-12-22T10:00:00Z'), [])).toBe(false)
    expect(shouldRunToday(new Date('2026-12-20T10:00:00Z'), [])).toBe(false)
  })

  it('uses Madrid time, not UTC', () => {
    // Sunday 23:30 UTC is already Monday 00:30 in Madrid.
    expect(shouldRunToday(new Date('2026-12-20T23:30:00Z'), [])).toBe(true)
    // Monday 23:30 UTC is already Tuesday in Madrid.
    expect(shouldRunToday(new Date('2026-12-21T23:30:00Z'), [])).toBe(false)
  })

  it('--force runs any day', () => {
    expect(shouldRunToday(new Date('2026-12-22T10:00:00Z'), ['--force'])).toBe(true)
  })
})
