export type DiabetesType = 't1' | 't2' | 'other'
type Regimen = 'basal-only' | 'basal-bolus' | 'premixed'
export type Drug = {
  id: string
  name: string
  drugClass: string
  unit: 'mg' | 'U' | null
  insulinRole?: 'basal' | 'bolus' | 'premixed' | 'fixed'
}
export type Rule = {
  id: string
  for: string[]
  types: string[]
  regimen?: Regimen
  frequency?: string
  differsFrom?: string[]
  advice: string
  source: string
  page: string
  status: 'UNVERIFIED' | 'REVIEWED'
}
export type DoseData = { drugs: Drug[]; rules: Rule[] }
export type Med = { drug: string; frequency: string; dose: number }
export type Reason =
  | 'custom'
  | 'invalid-dose'
  | 'missing-frequency'
  | 'insulin-combination'
  | 'no-rule'
  | 'unreviewed'
  | 'sources-differ'
export type Advice =
  | { drug: string; kind: 'advice'; statements: Rule[] }
  | { drug: string; kind: 'review'; reason: Reason; statements: Rule[] }

const CUSTOM = 'custom'

// null: the sources do not cover this mix of insulins.
function insulinRegimen(drugs: (Drug | null)[]): Regimen | null {
  // A custom drug could itself be insulin.
  if (drugs.includes(null)) return null
  const count = (role: Drug['insulinRole']) => drugs.filter((d) => d?.insulinRole === role).length
  const [basal, bolus, premixed, fixed] = [count('basal'), count('bolus'), count('premixed'), count('fixed')]
  if (fixed) return null
  if (premixed) return premixed === 1 && !basal && !bolus ? 'premixed' : null
  if (basal !== 1) return null
  return bolus ? 'basal-bolus' : 'basal-only'
}

export function adviseMeds(
  data: DoseData,
  meds: Med[],
  type: DiabetesType,
  { includeUnverified = false } = {},
): Advice[] {
  const drugs = meds.map((m) => {
    if (m.drug === CUSTOM) return null
    const drug = data.drugs.find((d) => d.id === m.drug)
    if (!drug) throw new Error(`Unknown drug: ${m.drug}`)
    return drug
  })
  const regimen = insulinRegimen(drugs)

  return meds.map((m, i): Advice => {
    const review = (reason: Reason, statements: Rule[] = []): Advice => ({ drug: m.drug, kind: 'review', reason, statements })
    const drug = drugs[i]
    if (!drug) return review('custom')
    if (!Number.isFinite(m.dose) || m.dose <= 0) return review('invalid-dose')
    if (!m.frequency) return review('missing-frequency')
    if (drug.insulinRole && drug.insulinRole !== 'fixed' && !regimen) return review('insulin-combination')

    const rules = data.rules.filter(
      (r) =>
        r.for.includes(drug.id) &&
        r.types.includes(type) &&
        (!r.regimen || r.regimen === regimen) &&
        (!r.frequency || r.frequency === m.frequency),
    )
    if (rules.length === 0) return review('no-rule')
    if (!includeUnverified && rules.some((r) => r.status !== 'REVIEWED')) return review('unreviewed')
    if (rules.some((r) => rules.some((other) => r.differsFrom?.includes(other.id)))) return review('sources-differ', rules)
    return { drug: m.drug, kind: 'advice', statements: rules }
  })
}
