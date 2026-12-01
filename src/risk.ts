export type Question = {
  id: string
  label: string
  select: 'one' | 'many'
  options: { id: string; label: string; value: number; source: string; page: string; status: 'UNVERIFIED' | 'REVIEWED' }[]
}
export type Answers = Record<string, string[]>
export type Band = 'low' | 'moderate' | 'high'
// Cases the source does not settle. See OPEN_QUESTIONS.md.
export type Review = 'below-zero' | 'high-factor-offset'
export type Assessment = { total: number; band: Band | null; missing: string[]; review: Review[] }

export function assessRisk(questions: Question[], answers: Answers): Assessment {
  for (const id of Object.keys(answers)) {
    if (!questions.some((q) => q.id === id)) throw new Error(`Unknown question: ${id}`)
  }

  const values: number[] = []
  const missing: string[] = []
  for (const q of questions) {
    const picked = answers[q.id] ?? []
    if (picked.length === 0) missing.push(q.id)
    if (new Set(picked).size !== picked.length) throw new Error(`Duplicate answer: ${q.id}`)
    if (q.select === 'one' && picked.length > 1) throw new Error(`One answer only: ${q.id}`)
    for (const id of picked) {
      const option = q.options.find((o) => o.id === id)
      if (!option) throw new Error(`Unknown option: ${q.id}/${id}`)
      values.push(option.value)
    }
  }

  const total = values.reduce((sum, v) => sum + v, 0)
  const review: Review[] = []
  if (missing.length === 0) {
    if (total < 0) review.push('below-zero')
    if (total <= 6 && values.some((v) => v > 6)) review.push('high-factor-offset')
  }

  // S1 Figure 2: low 0-3, moderate 3.25-6, high above 6. Scores are multiples of 0.25.
  const band = missing.length || review.length ? null : total <= 3 ? 'low' : total <= 6 ? 'moderate' : 'high'
  return { total, band, missing, review }
}
