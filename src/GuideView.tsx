import { useState } from 'react'
import { dose, includeUnverified } from './content'
import { cite } from './plan'
import { s } from './strings'

const t = s.guide
const classes = [...new Set(dose.drugs.map((d) => d.drugClass))]
const nameOf = (id: string) => dose.drugs.find((d) => d.id === id)!.name

export function GuideView() {
  const [group, setGroup] = useState(classes[0]!)
  const drugs = dose.drugs.filter((d) => d.drugClass === group)
  const all = dose.rules.filter((r) => drugs.some((d) => r.for.includes(d.id)))
  const rules = all.filter((r) => includeUnverified || r.status === 'REVIEWED')
  const without = drugs.filter((d) => !all.some((r) => r.for.includes(d.id)))

  return (
    <>
      <div className="banner">
        <p aria-hidden="true">{group}</p>
      </div>
      <label className="guide-choice">
        {t.choose}
        <select value={group} onChange={(e) => setGroup(e.target.value)}>
          {classes.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      {all.length > 0 && rules.length === 0 && <p>{t.unreviewed}</p>}
      {rules.map((r) => (
        <section key={r.id} className="card">
          <h2>{r.for.map(nameOf).join(', ')}</h2>
          <p className="muted">
            {[
              r.types.map((x) => t.types[x as keyof typeof t.types]).join(' and '),
              r.regimen && t.regimens[r.regimen],
              r.frequency ?? t.any,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <p>
            {r.advice} {cite(r)}
          </p>
          {r.differsFrom && <p className="error">{t.differs}</p>}
        </section>
      ))}
      {without.length > 0 && (
        <p>
          {t.noRule}: {without.map((d) => d.name).join(', ')}.
        </p>
      )}
    </>
  )
}
