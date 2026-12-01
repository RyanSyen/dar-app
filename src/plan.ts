import type { Advice, DiabetesType, Med } from './dose'
import type { Answers, Assessment, Band } from './risk'
import { s } from './strings'

type Sourced = { source: string; page: string }
type Text = Sourced & { value: string; status: 'UNVERIFIED' | 'REVIEWED'; reviewer?: string; date?: string }
export type Texts = Record<Band | 'followUp', Text>
export type Topic = { id: string; title: string; items: Text[]; links?: { label: string; url: string }[] }
export type PlanMed = Med & { name: string; unit: string; note: string }
export type PlanItem = { heading?: string; lines: string[]; note?: string }
export type PlanCard = { id: 'risk' | 'education' | 'meds' | 'followUp'; title: string; items: PlanItem[] }

const t = s.plan

export const cite = ({ source, page }: Sourced) => `[${source}, ${/^[\divxlc]+$/.test(page) ? 'page ' : ''}${page}]`

function riskLines(risk: Assessment | null, texts: Texts): string[] {
  if (!risk) return [t.notAssessed]
  if (risk.missing.length) return [t.incomplete(risk.missing.length)]
  if (!risk.band) return [t.noBand(risk.total), ...risk.review.map((r) => t.reviews[r])]
  const text = texts[risk.band]
  return [t.band(t.bands[risk.band], risk.total), `${text.value} ${cite(text)}`]
}

function medItem(med: PlanMed, advice: Advice, i: number): PlanItem {
  const dose = Number.isFinite(med.dose) && med.dose > 0 ? `${med.dose} ${med.unit}` : t.noDose
  const refusal = advice.kind === 'review' ? [`${t.refusal} ${t.reasons[advice.reason]}`] : []
  return {
    heading: `${i + 1}. ${[med.name, dose, med.frequency].filter(Boolean).join(' ')}`,
    lines: [...refusal, ...advice.statements.map((s) => `${s.advice} ${cite(s)}`)],
    note: med.note.trim(),
  }
}

export function buildPlan(input: {
  risk: Assessment | null
  texts: Texts
  meds: PlanMed[]
  advice: Advice[]
  education?: Topic[]
}): PlanCard[] {
  const { risk, texts, meds, advice, education = [] } = input
  const cards: PlanCard[] = [{ id: 'risk', title: t.risk, items: [{ lines: riskLines(risk, texts) }] }]
  if (education.length) {
    const items = education.map((topic) => ({
      heading: topic.title,
      lines: topic.items.map((i) => `${i.value} ${cite(i)}`),
    }))
    cards.push({ id: 'education', title: t.education, items })
  }
  if (meds.length) {
    cards.push({ id: 'meds', title: t.meds, items: meds.map((m, i) => medItem(m, advice[i]!, i)) })
  }
  const followUp = `${texts.followUp.value} ${cite(texts.followUp)}`
  return [...cards, { id: 'followUp', title: t.followUp, items: [{ lines: [followUp] }] }]
}

export const planText = (cards: PlanCard[]) =>
  [
    ...cards.map((c) =>
      [c.title, ...c.items.flatMap((i) => [i.heading, ...i.lines, i.note && t.note(i.note)])]
        .filter(Boolean)
        .join('\n'),
    ),
    s.disclaimer,
  ].join('\n\n')

export function typeConflict(answers: Answers, type: DiabetesType) {
  const answer = answers.type?.[0]
  return (answer === 't1' && type === 't2') || (answer === 't2' && type === 't1')
}

export function contentReview(data: unknown): { unreviewed: number; latest: string } {
  let unreviewed = 0
  let latest = ''
  const visit = (value: unknown) => {
    if (typeof value !== 'object' || value === null) return
    const item = value as Partial<Text>
    if ('source' in item) {
      if (item.status === 'REVIEWED' && item.reviewer && item.date) latest = item.date > latest ? item.date : latest
      else unreviewed++
    }
    Object.values(value).forEach(visit)
  }
  visit(data)
  return { unreviewed, latest }
}
