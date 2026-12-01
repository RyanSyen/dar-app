// Expected results are typed from S3 (pages 192-194) and S4 (pages 28-33), not read from dose.json.
import Ajv from 'ajv/dist/2020'
import { describe, expect, it } from 'vitest'
import data from '../clinical/dose.json'
import schema from '../clinical/dose.schema.json'
import { adviseMeds, type DiabetesType, type DoseData, type Med } from './dose'

const dose = data as DoseData
const dev = { includeUnverified: true }
const med = (drug: string, frequency = 'OD'): Med => ({ drug, frequency, dose: 10 })
const advise = (meds: Med[], type: DiabetesType = 't2') => adviseMeds(dose, meds, type, dev)
const one = (drug: string, frequency?: string, type?: DiabetesType) => advise([med(drug, frequency)], type)[0]!
const cites = (a: { statements: { source: string; page: string }[] }) =>
  a.statements.map((s) => `${s.source} p${s.page}`).sort()
const text = (a: { statements: { advice: string }[] }) => a.statements.map((s) => s.advice).join(' ')

const DRUGS = [
  'metformin', 'metforminXr', 'gliclazide', 'gliclazideMr', 'glimepiride', 'glipizide', 'glibenclamide',
  'sitagliptin', 'vildagliptin', 'linagliptin', 'saxagliptin', 'empagliflozin', 'dapagliflozin', 'canagliflozin',
  'luseogliflozin', 'ertugliflozin', 'pioglitazone', 'rosiglitazone', 'acarbose', 'repaglinide', 'nateglinide',
  'semaglutideOral', 'exenatide', 'liraglutide', 'dulaglutide', 'semaglutideSc', 'lixisenatide', 'tirzepatide',
  'aspart', 'lispro', 'glulisine', 'regular', 'nph', 'glargine100', 'glargine300', 'detemir', 'degludec',
  'premixed3070', 'glargineLixisenatide', 'aspartMix30', 'degludecAspart', 'lisproMix25', 'lisproMix50',
]

describe('dose data', () => {
  it('matches its schema', () => {
    const validate = new Ajv().compile(schema)
    validate(data)
    expect(validate.errors).toBeNull()
  })

  it('lists exactly the DaRApp drugs', () => {
    expect(dose.drugs.map((d) => d.id)).toEqual(DRUGS)
  })

  it('refers only to drugs and rules that exist', () => {
    const rules = dose.rules.map((r) => r.id)
    expect(new Set(rules).size).toBe(rules.length)
    expect(dose.rules.flatMap((r) => r.for).filter((id) => !DRUGS.includes(id))).toEqual([])
    expect(dose.rules.flatMap((r) => r.differsFrom ?? []).filter((id) => !rules.includes(id))).toEqual([])
  })

  it('uses only S3 and S4, and is all reviewed', () => {
    expect([...new Set(dose.rules.map((r) => r.source))].sort()).toEqual(['S3', 'S4'])
    expect(dose.rules.filter((r) => r.status !== 'REVIEWED')).toEqual([])
  })
})

describe('oral and injectable drugs, type 2', () => {
  // S4 Table 3 is page 29, S3 Table 6-5 is page 193.
  it.each([
    ['acarbose', 'TDS', ['S3 p193', 'S4 p29']],
    ['metformin', 'OD', ['S3 p193']],
    ['metformin', 'BD', ['S3 p193', 'S4 p29']],
    ['repaglinide', 'TDS', ['S3 p193', 'S4 p29']],
    ['nateglinide', 'TDS', ['S3 p193', 'S4 p29']],
    ['glibenclamide', 'BD', ['S3 p193', 'S4 p29']],
    ['gliclazide', 'BD', ['S3 p193', 'S4 p29']],
    ['gliclazideMr', 'OD', ['S3 p193', 'S4 p29']],
    ['glimepiride', 'OD', ['S3 p193', 'S4 p29']],
    ...['empagliflozin', 'dapagliflozin', 'canagliflozin', 'luseogliflozin', 'ertugliflozin'].map(
      (d) => [d, 'OD', ['S3 p192', 'S3 p193', 'S4 p29']] as const,
    ),
    ...['exenatide', 'liraglutide', 'semaglutideSc'].map((d) => [d, 'OD', ['S3 p193', 'S4 p28']] as const),
    ...['lixisenatide', 'dulaglutide'].map((d) => [d, 'OD', ['S3 p193', 'S3 p193', 'S4 p28']] as const),
  ] as [string, string, string[]][])('%s %s has agreed advice', (drug, frequency, sources) => {
    const a = one(drug, frequency)
    expect(a.kind).toBe('advice')
    expect(cites(a)).toEqual(sources)
  })

  it.each([
    ['metformin', 'TDS'],
    ['metforminXr', 'OD'],
    ['sitagliptin', 'OD'],
    ['vildagliptin', 'BD'],
    ['linagliptin', 'OD'],
    ['saxagliptin', 'OD'],
    ['pioglitazone', 'OD'],
    ['rosiglitazone', 'OD'],
  ])('%s %s: S3 and S4 differ, so both are shown for review', (drug, frequency) => {
    const a = one(drug, frequency)
    expect(a).toMatchObject({ kind: 'review', reason: 'sources-differ' })
    expect(cites(a)).toEqual(['S3 p193', 'S4 p29'])
  })

  it.each(['glipizide', 'semaglutideOral', 'tirzepatide'])('%s has no rule', (drug) => {
    expect(one(drug)).toMatchObject({ kind: 'review', reason: 'no-rule', statements: [] })
  })

  it.each([
    ['metformin', 'TDS', /two thirds.*iftar.*one third.*sahur/i],
    ['metforminXr', 'OD', /full dose at iftar/i],
    ['glibenclamide', 'BD', /sahur: reduce or omit/i],
    ['gliclazide', 'BD', /sahur: reduce, omit or switch timing to iftar/i],
    ['gliclazideMr', 'OD', /switch timing to iftar.*may need to reduce/i],
    ['glimepiride', 'OD', /switch timing to iftar.*may need to reduce/i],
    ['empagliflozin', 'OD', /stage 3/i],
    ['liraglutide', 'OD', /no dose.*iftar/i],
    ['dulaglutide', 'OD', /data.*lacking/i],
    ['acarbose', 'TDS', /^no change[^]*no change/i],
  ])('%s %s says what the source says', (drug, frequency, pattern) => {
    expect(text(one(drug, frequency))).toMatch(pattern)
  })

  it('does not give the gliclazide MR advice for plain gliclazide, or the reverse', () => {
    expect(text(one('gliclazide', 'BD'))).not.toMatch(/may need to reduce/i)
    expect(text(one('gliclazideMr'))).not.toMatch(/omit/i)
  })
})

describe('insulin, type 2 (S4 Table 4 pages 32-33, S3 Table 6-6 page 194)', () => {
  it.each(['nph', 'glargine100', 'glargine300', 'detemir', 'degludec'])('%s alone is basal only', (drug) => {
    const a = one(drug)
    expect(a.kind).toBe('advice')
    expect(cites(a)).toEqual(['S3 p194', 'S4 p32'])
    expect(text(a)).toMatch(/bedtime or after iftar[^]*15-30%/i)
  })

  it.each(['premixed3070', 'aspartMix30', 'lisproMix25', 'lisproMix50'])('%s once daily', (drug) => {
    const a = one(drug, 'OD')
    expect(a.kind).toBe('advice')
    expect(cites(a)).toEqual(['S3 p194', 'S4 p32'])
    expect(text(a)).toMatch(/usual dose at iftar/i)
  })

  it.each(['premixed3070', 'aspartMix30', 'lisproMix25', 'lisproMix50'])('%s twice daily', (drug) => {
    const a = one(drug, 'BD')
    expect(a.kind).toBe('advice')
    expect(cites(a)).toEqual(['S3 p194', 'S4 p32'])
    expect(text(a)).toMatch(/morning dose at iftar.*evening dose at sahur.*20-50%/i)
    expect(text(a)).toMatch(/short or rapid acting/i)
  })

  it('premixed three times daily has no rule', () => {
    expect(one('aspartMix30', 'TDS')).toMatchObject({ kind: 'review', reason: 'no-rule' })
  })

  it.each(['aspart', 'lispro', 'glulisine', 'regular'])('basal with %s is basal bolus', (bolus) => {
    const [basal, meal] = advise([med('glargine100'), med(bolus, 'TDS')])
    expect(basal).toMatchObject({ kind: 'advice' })
    expect(cites(basal!)).toEqual(['S3 p194', 'S4 p33'])
    expect(text(basal!)).not.toMatch(/15-30%/)
    expect(meal).toMatchObject({ kind: 'review', reason: 'sources-differ' })
    expect(cites(meal!)).toEqual(['S3 p194', 'S4 p33'])
    expect(text(meal!)).toMatch(/lunch: omit/i)
  })

  it.each([
    ['bolus alone', [med('aspart', 'TDS')]],
    ['two basals', [med('nph'), med('detemir')]],
    ['premixed with basal', [med('aspartMix30', 'BD'), med('glargine100')]],
    ['premixed with bolus', [med('aspartMix30', 'BD'), med('aspart')]],
    ['two premixed', [med('aspartMix30'), med('lisproMix25')]],
    ['basal with an unnamed custom drug', [med('glargine100'), med('custom')]],
    ['basal with a fixed combination', [med('glargine100'), med('degludecAspart')]],
  ])('%s is sent for review', (_, meds) => {
    expect(advise(meds)[0]).toMatchObject({ kind: 'review', reason: 'insulin-combination', statements: [] })
  })

  it.each(['degludecAspart', 'glargineLixisenatide'])('%s has no rule', (drug) => {
    expect(one(drug)).toMatchObject({ kind: 'review', reason: 'no-rule' })
  })

  it('an oral drug does not change the insulin regimen', () => {
    expect(advise([med('glargine100'), med('metformin', 'BD')])[0]!.kind).toBe('advice')
  })
})

describe('type 1 (only S4 Table 4 covers it)', () => {
  it.each([
    ['basal only', [med('glargine100')]],
    ['premixed once daily', [med('aspartMix30', 'OD')]],
    ['an oral drug', [med('metformin', 'BD')]],
    ['a GLP-1 drug', [med('liraglutide')]],
  ])('%s has no rule', (_, meds) => {
    expect(advise(meds, 't1')[0]).toMatchObject({ kind: 'review', reason: 'no-rule' })
  })

  it('premixed twice daily uses S4 only, without the short or rapid acting option', () => {
    const a = one('aspartMix30', 'BD', 't1')
    expect(a.kind).toBe('advice')
    expect(cites(a)).toEqual(['S4 p32'])
    expect(text(a)).toMatch(/20-50%/)
    expect(text(a)).not.toMatch(/short or rapid/i)
  })

  it('basal bolus uses S4 only and gives the 15-30% total reduction note', () => {
    const [basal, meal] = advise([med('glargine100'), med('aspart', 'TDS')], 't1')
    expect(basal!.kind).toBe('advice')
    expect(meal!.kind).toBe('advice')
    expect(cites(basal!)).toEqual(['S4 p33', 'S4 p33'])
    expect(cites(meal!)).toEqual(['S4 p33', 'S4 p33'])
    expect(text(basal!)).toMatch(/15-30%/)
  })
})

describe('no recommendation', () => {
  it('any other type of diabetes has no rule', () => {
    expect(one('metformin', 'BD', 'other')).toMatchObject({ kind: 'review', reason: 'no-rule' })
    expect(one('glargine100', 'OD', 'other')).toMatchObject({ kind: 'review', reason: 'no-rule' })
  })

  it('unreviewed rules are withheld unless asked for', () => {
    const none: DoseData = { ...dose, rules: dose.rules.map((r) => ({ ...r, status: 'UNVERIFIED' as const })) }
    expect(adviseMeds(none, [med('acarbose', 'TDS')], 't2')[0]).toMatchObject({
      kind: 'review',
      reason: 'unreviewed',
      statements: [],
    })
  })

  it('a withheld rule still blocks advice from the reviewed one', () => {
    const half: DoseData = {
      ...dose,
      rules: dose.rules.map((r) => ({ ...r, status: r.source === 'S4' ? ('REVIEWED' as const) : ('UNVERIFIED' as const) })),
    }
    expect(adviseMeds(half, [med('sitagliptin')], 't2')[0]).toMatchObject({ kind: 'review', reason: 'unreviewed' })
  })

  it('reviewed rules are given without the dev option', () => {
    const all: DoseData = { ...dose, rules: dose.rules.map((r) => ({ ...r, status: 'REVIEWED' as const })) }
    expect(adviseMeds(all, [med('acarbose', 'TDS')], 't2')[0]!.kind).toBe('advice')
  })

  it('custom drugs get no advice', () => {
    expect(one('custom')).toMatchObject({ kind: 'review', reason: 'custom', statements: [] })
  })

  it.each([0, -1, NaN, Infinity])('dose %d is invalid', (d) => {
    expect(advise([{ drug: 'acarbose', frequency: 'TDS', dose: d }])[0]).toMatchObject({
      kind: 'review',
      reason: 'invalid-dose',
      statements: [],
    })
  })

  it('a missing frequency is sent for review', () => {
    expect(one('acarbose', '')).toMatchObject({ kind: 'review', reason: 'missing-frequency', statements: [] })
  })

  it('an unknown drug is rejected', () => {
    expect(() => one('nope')).toThrow('Unknown drug: nope')
  })

  it('returns one result per medication, in order', () => {
    expect(advise([med('acarbose'), med('custom'), med('tirzepatide')]).map((a) => a.drug)).toEqual([
      'acarbose',
      'custom',
      'tirzepatide',
    ])
  })
})
