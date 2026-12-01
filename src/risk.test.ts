// Expected values are typed from S1 Figures 1 and 2 (see SOURCES.md), not read from risk.json.
import Ajv from 'ajv/dist/2020'
import { describe, expect, it } from 'vitest'
import questions from '../clinical/risk.json'
import schema from '../clinical/risk.schema.json'
import { type Answers, assessRisk, type Question } from './risk'

const qs = questions as Question[]

const FIGURE_1: Record<string, Record<string, number>> = {
  pregnancy: { yes: 6.5, no: 0 }, // "no" is from DaRApp, not Figure 1
  type: { t2: 0, t1: 1 },
  frailty: { normal: 0, over70alone: 1, mildModerate: 4, advanced: 6.5, cognitive: 6.5 },
  hypo: { none: 0, under1: 0.5, w1to2: 1, w3to5: 2, w6to7: 3, daily: 4, severe: 5, unaware: 6.5 },
  nephropathy: { over60: 0, e45to60: 2, e30to45: 4, under30: 6.5 },
  microvascular: { n0: 0, n1: 1, n2: 2, n3: 3 },
  macrovascular: { none: 0, stable: 2, unstable: 6.5 },
  labour: { low: 0, moderate: 2, high: 4 },
  emergencies: { none: 0, m4to6: 1, m2to3: 2, lastMonth: 3.5 },
  treatment: {
    nutritionOrMono: 0,
    twoPlus: 0.25,
    modernSu: 0.5,
    glibenclamideGlipizide: 0.75,
    shortInsulin: 0.75,
    ultraLongBasal: 0.75,
    standardBasal: 1,
    aid: 1,
    openLoopPump: 1.5,
    premixedOd: 1.5,
    premixedMultiple: 2,
  },
  monitoring: { cgm: -0.5, indicated: 0, suboptimal: 1, notDone: 2 },
  duration: { under10: 0, y10to20: 0.5, over20: 1 },
  hba1c: { under7_5: 0, p7_5to9: 0.5, over9: 1 },
  education: { yes: 0, no: 1 },
  fastingHours: { under16: 0, over16: 1 },
}

// Every question at a score of 0.
const zero: Answers = Object.fromEntries(
  Object.entries(FIGURE_1).map(([q, options]) => [q, [Object.keys(options).find((o) => options[o] === 0)!]]),
)
const assess = (changes: Answers = {}) => assessRisk(qs, { ...zero, ...changes })

describe('risk data', () => {
  it('matches its schema', () => {
    const validate = new Ajv().compile(schema)
    validate(questions)
    expect(validate.errors).toBeNull()
  })

  it('has exactly the Figure 1 options and scores, in DaRApp question order', () => {
    const actual = qs.map((q) => [q.id, Object.fromEntries(q.options.map((o) => [o.id, o.value]))])
    expect(Object.fromEntries(actual)).toEqual(FIGURE_1)
    expect(qs.map((q) => q.id)).toEqual(Object.keys(FIGURE_1))
  })

  it('allows several answers only for treatment', () => {
    expect(qs.filter((q) => q.select === 'many').map((q) => q.id)).toEqual(['treatment'])
  })

  it('claims no clinician review yet', () => {
    expect(qs.flatMap((q) => q.options).filter((o) => o.status !== 'UNVERIFIED')).toEqual([])
  })
})

describe('total score (S1 Figure 1: sum of the individual risk points)', () => {
  const options = Object.entries(FIGURE_1).flatMap(([q, o]) => Object.entries(o).map(([id, v]) => [q, id, v] as const))

  it.each(options)('%s = %s scores %d', (question, option, value) => {
    expect(assess({ [question]: [option] }).total).toBe(value)
  })

  it('adds the questions together', () => {
    expect(assess({ type: ['t1'], duration: ['over20'], hba1c: ['p7_5to9'] }).total).toBe(2.5)
  })

  it('adds all selected treatments', () => {
    expect(assess({ treatment: ['standardBasal', 'shortInsulin', 'modernSu'] }).total).toBe(2.25)
  })
})

describe('band (S1 Figure 2)', () => {
  it.each([
    [0, 'low', {}],
    [3, 'low', { microvascular: ['n3'] }],
    [3.25, 'moderate', { microvascular: ['n3'], treatment: ['twoPlus'] }],
    [6, 'moderate', { frailty: ['mildModerate'], labour: ['moderate'] }],
    [6.25, 'high', { frailty: ['mildModerate'], labour: ['moderate'], treatment: ['twoPlus'] }],
    [6.5, 'high', { pregnancy: ['yes'] }],
  ] as const)('%d is %s', (total, band, changes) => {
    expect(assess(changes as unknown as Answers)).toEqual({ total, band, missing: [], review: [] })
  })
})

describe('no band is given', () => {
  it('before anything is answered', () => {
    expect(assessRisk(qs, {})).toEqual({ total: 0, band: null, missing: Object.keys(FIGURE_1), review: [] })
  })

  it.each(Object.keys(FIGURE_1))('when %s is unanswered', (question) => {
    expect(assess({ [question]: [] })).toMatchObject({ band: null, missing: [question] })
  })

  it('when incomplete, even with a score above 6', () => {
    expect(assessRisk(qs, { pregnancy: ['yes'] })).toMatchObject({ total: 6.5, band: null })
  })

  it('when the total is below 0, which Figure 2 does not cover', () => {
    expect(assess({ monitoring: ['cgm'] })).toMatchObject({ total: -0.5, band: null, review: ['below-zero'] })
  })

  it.each([
    ['pregnancy', 'yes'],
    ['frailty', 'advanced'],
    ['frailty', 'cognitive'],
    ['hypo', 'unaware'],
    ['nephropathy', 'under30'],
    ['macrovascular', 'unstable'],
  ])('when CGM brings a 6.5-point factor (%s: %s) down to 6', (question, option) => {
    expect(assess({ [question]: [option], monitoring: ['cgm'] })).toMatchObject({
      total: 6,
      band: null,
      review: ['high-factor-offset'],
    })
  })
})

describe('a 6.5-point factor with CGM and other risk', () => {
  it('stays high when the total is above 6', () => {
    expect(assess({ pregnancy: ['yes'], type: ['t1'], monitoring: ['cgm'] })).toMatchObject({
      total: 7,
      band: 'high',
      review: [],
    })
  })
})

describe('invalid input is rejected', () => {
  it('unknown question', () => {
    expect(() => assess({ nope: ['yes'] })).toThrow('Unknown question: nope')
  })

  it('unknown option', () => {
    expect(() => assess({ type: ['t3'] })).toThrow('Unknown option: type/t3')
  })

  it('two answers to a single-choice question', () => {
    expect(() => assess({ type: ['t1', 't2'] })).toThrow('One answer only: type')
  })

  it('the same treatment twice', () => {
    expect(() => assess({ treatment: ['aid', 'aid'] })).toThrow('Duplicate answer: treatment')
  })
})
