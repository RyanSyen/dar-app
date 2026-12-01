// Calculated (Umm al-Qura). Officially announced dates may differ.
const format = new Intl.DateTimeFormat('en-GB-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' })

export const hijriDate = (date: Date) => format.format(date).replace(/ AH$/, '')

export function daysToRamadan(date: Date) {
  for (let days = 0; days < 400; days++) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12)
    if (hijriDate(d).includes('Ramadan')) return days
  }
  throw new Error('No Ramadan found within 400 days')
}
