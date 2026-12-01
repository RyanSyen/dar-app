// Calculated (Umm al-Qura). Officially announced dates may differ.
// Months are read as numbers, because a browser can have the calendar without its month names.
const format = new Intl.DateTimeFormat('en-GB-u-ca-islamic-umalqura-nu-latn', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
})
const MONTHS = [
  'Muharram',
  'Safar',
  'Rabiʻ I',
  'Rabiʻ II',
  'Jumada I',
  'Jumada II',
  'Rajab',
  'Shaʻban',
  'Ramadan',
  'Shawwal',
  'Dhuʻl-Qiʻdah',
  'Dhuʻl-Hijjah',
]

// undefined when the browser has no Islamic calendar
export function hijriDate(date: Date) {
  if (!format.resolvedOptions().calendar.startsWith('islamic')) return undefined
  const parts = format.formatToParts(date)
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  const month = MONTHS[part('month') - 1]
  return month && `${part('day')} ${month} ${part('year')}`
}

export function daysToRamadan(date: Date) {
  for (let days = 0; days < 400; days++) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12)
    if (hijriDate(d)?.includes('Ramadan')) return days
  }
  return undefined
}
