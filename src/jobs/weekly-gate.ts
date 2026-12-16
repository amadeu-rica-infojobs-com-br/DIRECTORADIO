/**
 * The Fly machine wakes up every day (`--schedule daily`: Fly cannot pin a weekday), but the job only
 * does its work on Mondays, Madrid time. `--force` runs it any day, for manual runs.
 */
export function shouldRunToday(now: Date, argv: string[]): boolean {
  if (argv.includes('--force')) return true
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Madrid', weekday: 'short' }).format(now)
  return weekday === 'Mon'
}
