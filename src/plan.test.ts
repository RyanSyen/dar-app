import Ajv from 'ajv/dist/2020'
import { describe, expect, it } from 'vitest'
import doseData from '../clinical/dose.json'
import educationData from '../clinical/education.json'
import riskData from '../clinical/risk.json'
import textData from '../clinical/texts.json'
import textSchema from '../clinical/texts.schema.json'
import { adviseMeds, type DoseData } from './dose'
import { buildPlan, contentReview, planText, type PlanMed, type Texts, typeConflict } from './plan'
import { assessRisk, type Assessment, type Question } from './risk'

const texts = textData as Texts
const dose = doseData as DoseData
const bandOf = (band: Assessment['band']): Assessment => ({ total: 4, band, missing: [], review: [] })
const med = (over: Partial<PlanMed> = {}): PlanMed => ({
  drug: 'acarbose',
  name: 'Acarbose',
  dose: 50,
  unit: 'mg',
  frequency: 'TDS',
  note: '',
  ...over,
})
const plan = (risk: Assessment | null, meds: PlanMed[] = []) =>
  buildPlan({ risk, texts, meds, advice: adviseMeds(dose, meds, 't2', { includeUnverified: true }) })
const textOf = (risk: Assessment | null, meds: PlanMed[] = []) => planText(plan(risk, meds))

describe('texts', () => {
  it('match the schema', () => {
    const validate = new Ajv().compile(textSchema)
    validate(textData)
    expect(validate.errors).toBeNull()
  })

  it('are all reviewed', () => {
    expect(Object.values(texts).map((t) => t.status)).toEqual(Array(4).fill('REVIEWED'))
  })
})

describe('risk card', () => {
  it.each([
    ['low', 'Low risk', /probably safe/i],
    ['moderate', 'Moderate risk', /uncertain/i],
    ['high', 'High risk', /probably unsafe/i],
  ] as const)('%s shows the band, score and S1 Figure 3 advice with its source', (band, label, advice) => {
    const t = textOf(bandOf(band))
    expect(t).toContain(`${label} (score 4)`)
    expect(t).toMatch(advice)
    expect(t).toContain('[S1, Figure 3]')
  })

  it('says it was not done when there is no assessment', () => {
    expect(textOf(null)).toContain('Risk not assessed')
    expect(textOf(null)).not.toMatch(/(low|moderate|high) risk/i)
  })

  it('shows Incomplete with the number left, and no band or advice', () => {
    const t = textOf(assessRisk(riskData as Question[], { pregnancy: ['yes'] }))
    expect(t).toContain('Incomplete: 14 questions not answered')
    expect(t).not.toMatch(/(low|moderate|high) risk|safe/i)
  })

  it.each([
    ['below-zero', 'The total is below 0'],
    ['high-factor-offset', 'A 6.5-point factor is present'],
  ] as const)('%s asks for clinician review with the reason, without a band', (flag, reason) => {
    const t = textOf({ total: 6, band: null, missing: [], review: [flag] })
    expect(t).toContain('No risk band, clinician review required')
    expect(t).toContain(reason)
    expect(t).not.toMatch(/(low|moderate|high) risk/i)
  })
})

describe('medication card', () => {
  it('shows the drug as entered, the advice and its source', () => {
    const t = textOf(null, [med()])
    expect(t).toContain('1. Acarbose 50 mg TDS')
    expect(t).toContain('No change at iftar or sahur. [S4, page 29]')
  })

  it('adds the clinician note', () => {
    expect(textOf(null, [med({ note: 'Review in 1 week' })])).toContain('New dose or notes: Review in 1 week')
  })

  it('leaves the note line out when blank', () => {
    expect(textOf(null, [med({ note: '  ' })])).not.toContain('New dose or notes')
  })

  it('shows both statements under the refusal when sources differ', () => {
    const t = textOf(null, [med({ drug: 'sitagliptin', name: 'Sitagliptin' })])
    expect(t).toContain('No recommendation, clinician review required')
    expect(t).toContain('The sources differ')
    expect(t).toContain('[S4, page 29]')
    expect(t).toContain('[S3, page 193]')
  })

  it.each([
    ['custom', { drug: 'custom', name: 'X' }, 'own entry'],
    ['invalid dose', { dose: 0 }, 'dose'],
    ['no frequency', { frequency: '' }, 'frequency'],
    ['no rule', { drug: 'tirzepatide', name: 'Tirzepatide' }, 'No rule'],
    ['insulin combination', { drug: 'aspart', name: 'Insulin aspart' }, 'insulins'],
  ])('%s gives the refusal and its reason, with no statement', (_, over, reason) => {
    const items = plan(null, [med(over)]).find((c) => c.id === 'meds')!.items[0]!.lines
    expect(items).toHaveLength(1)
    expect(items[0]).toContain('No recommendation, clinician review required')
    expect(items[0]).toContain(reason)
  })

  it('is left out when there are no medications', () => {
    expect(plan(null).map((c) => c.id)).toEqual(['risk', 'followUp'])
  })

  it('withholds advice from unreviewed rules', () => {
    const none = { ...dose, rules: dose.rules.map((r) => ({ ...r, status: 'UNVERIFIED' as const })) }
    const t = planText(buildPlan({ risk: null, texts, meds: [med()], advice: adviseMeds(none, [med()], 't2') }))
    expect(t).toContain('No recommendation, clinician review required')
    expect(t).not.toContain('No change')
  })
})

describe('whole plan', () => {
  it('orders the cards', () => {
    expect(plan(bandOf('low'), [med()]).map((c) => c.id)).toEqual(['risk', 'meds', 'followUp'])
  })

  it('cites the follow-up advice', () => {
    expect(textOf(null)).toContain('[S4, page vi]')
  })

  it('carries the provider disclaimer', () => {
    expect(textOf(null)).toMatch(/healthcare providers.*clinical judgement/i)
  })
})

describe('diabetes type check', () => {
  it.each([
    ['t1', 't2', true],
    ['t2', 't1', true],
    ['t1', 't1', false],
    ['t2', 't2', false],
    ['t1', 'other', false],
    ['t2', 'other', false],
  ] as const)('risk answer %s with plan type %s: conflict %s', (answer, type, conflict) => {
    expect(typeConflict({ type: [answer] }, type)).toBe(conflict)
  })

  it('has no conflict when the risk question is unanswered', () => {
    expect(typeConflict({}, 't1')).toBe(false)
  })
})

describe('content review', () => {
  const item = { source: 'S1', status: 'REVIEWED', reviewer: 'Dr A', date: '2026-12-01' }

  it('counts unreviewed items at any depth', () => {
    const data = [{ a: [{ ...item, status: 'UNVERIFIED' }, item] }]
    expect(contentReview(data)).toEqual({ unreviewed: 1, latest: '2026-12-01' })
  })

  it('counts a review without reviewer or date as unreviewed', () => {
    expect(contentReview([{ ...item, reviewer: undefined }, { ...item, date: '' }]).unreviewed).toBe(2)
  })

  it('gives the latest review date', () => {
    expect(contentReview([item, { ...item, date: '2027-01-05' }, item])).toEqual({ unreviewed: 0, latest: '2027-01-05' })
  })

  it('counts every clinical item in this repository, and all are reviewed', () => {
    const options = (riskData as Question[]).flatMap((q) => q.options).length
    const lessons = educationData.flatMap((topic) => topic.items as object[]).length
    const expected = options + dose.rules.length + Object.keys(texts).length + lessons
    const all = [riskData, doseData, textData, educationData]
    const none = JSON.parse(JSON.stringify(all).replaceAll('"REVIEWED"', '"UNVERIFIED"'))
    expect(contentReview(none).unreviewed).toBe(expected)
    expect(contentReview(all).unreviewed).toBe(0)
  })
})
