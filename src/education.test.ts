// Expected facts are typed from S3 (pages 190-192) and S4 (pages 20-25), not read from education.json.
import Ajv from 'ajv/dist/2020'
import { describe, expect, it } from 'vitest'
import data from '../clinical/education.json'
import schema from '../clinical/education.schema.json'
import textData from '../clinical/texts.json'
import { buildPlan, planText, type Texts, type Topic } from './plan'

const topics = data as Topic[]
const body = (id: string) => topics.find((t) => t.id === id)!.items.map((i) => i.value).join(' ')

describe('education data', () => {
  it('matches its schema', () => {
    const validate = new Ajv().compile(schema)
    validate(data)
    expect(validate.errors).toBeNull()
  })

  it('has the DaRApp topics in order', () => {
    expect(topics.map((t) => t.id)).toEqual(['rulings', 'meals', 'activity', 'smbg', 'breakFast', 'special'])
  })

  it('uses only S1, S3 and S4, and claims no clinician review yet', () => {
    const items = topics.flatMap((t) => t.items)
    expect([...new Set(items.map((i) => i.source))].sort()).toEqual(['S1', 'S3', 'S4'])
    expect(items.filter((i) => i.status !== 'UNVERIFIED')).toEqual([])
  })

  it('only links to rulings and restates none', () => {
    const rulings = topics.find((t) => t.id === 'rulings')!
    expect(rulings.items).toEqual([])
    expect(rulings.links!.length).toBeGreaterThan(0)
    expect(rulings.links!.every((l) => new URL(l.url).hostname.endsWith('muftiwp.gov.my'))).toBe(true)
  })

  it.each([
    ['breakFast', /below 3\.3 mmol\/L at any time/i],
    ['breakFast', /below 3\.9 mmol\/L in the first few hours[^.]*(sulphonylurea|SU)[^.]*meglitinide[^.]*insulin/i],
    ['breakFast', /above 16\.7 mmol\/L/i],
    ['breakFast', /symptoms of hypoglycaemia/i],
    ['breakFast', /severe dehydration/i],
    ['breakFast', /simple carbohydrate/i],
    ['meals', /never skip sahur/i],
    ['meals', /8 glasses/i],
    ['meals', /1-2 dates/i],
    ['activity', /1-2 hours after/i],
    ['activity', /avoid rigorous/i],
    ['smbg', /premixed twice daily or mealtime insulin/i],
    ['special', /pregnan[^.]*high risk/i],
    ['special', /kidney/i],
  ])('%s states %s', (id, pattern) => {
    expect(body(id)).toMatch(pattern)
  })

  it('does not use the DaRApp 4.0 threshold', () => {
    expect(body('breakFast')).not.toMatch(/4\.0/)
  })
})

describe('education in the plan', () => {
  const plan = (education: Topic[]) =>
    buildPlan({ risk: null, texts: textData as Texts, meds: [], advice: [], education })
  const chosen = topics.filter((t) => ['meals', 'breakFast'].includes(t.id))

  it('is left out when nothing is chosen', () => {
    expect(plan([]).map((c) => c.id)).toEqual(['risk', 'followUp'])
  })

  it('sits after risk and lists only the chosen topics', () => {
    const cards = plan(chosen)
    expect(cards.map((c) => c.id)).toEqual(['risk', 'education', 'followUp'])
    expect(cards[1]!.items.map((i) => i.heading)).toEqual(chosen.map((t) => t.title))
  })

  it('cites each line', () => {
    const lines = plan(chosen)[1]!.items.flatMap((i) => i.lines)
    expect(lines).toHaveLength(chosen.flatMap((t) => t.items).length)
    expect(lines.filter((l) => !/\[S[134], .+\]$/.test(l))).toEqual([])
    expect(planText(plan(chosen))).toMatch(/3\.3 mmol\/L/)
  })
})
