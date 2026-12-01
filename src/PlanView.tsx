import { type ReactNode, useState } from 'react'
import { contentVersion, dose, includeUnverified, questions, review, texts, topics } from './content'
import { adviseMeds, type DiabetesType } from './dose'
import { buildPlan, type PlanMed, planText } from './plan'
import { type Answers, assessRisk } from './risk'
import { s } from './strings'

const t = s.plan

export function PlanView(props: {
  answers: Answers
  meds: PlanMed[]
  onMeds: (m: PlanMed[]) => void
  type: DiabetesType | null
  patient: { name: string; ic: string }
  education: string[]
  controls: ReactNode
}) {
  const { answers, meds, onMeds, type, patient, education, controls } = props
  const [status, setStatus] = useState('')
  const assessed = Object.values(answers).some((a) => a.length)
  const cards = buildPlan({
    risk: assessed ? assessRisk(questions, answers) : null,
    texts,
    meds,
    advice: adviseMeds(dose, meds, type ?? 'other', { includeUnverified }),
    education: topics.filter((topic) => education.includes(topic.id)),
  })

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setStatus(t.copied)
    } catch {
      setStatus(t.copyFailed)
    }
  }

  return (
    <>
      {(patient.name || patient.ic) && (
        <p>
          {patient.name && (
            <>
              {s.patient.name}: {patient.name}{' '}
            </>
          )}
          {patient.ic && (
            <>
              {s.patient.ic}: {patient.ic}
            </>
          )}
        </p>
      )}
      {type && meds.length > 0 && (
        <p>
          {s.meds.typeLabel}: {s.meds.types[type]}
        </p>
      )}
      {cards.map((c) => (
        <section key={c.id} className={`card plan ${c.id}`}>
          <h2>{c.title}</h2>
          {c.items.map((item, i) => (
            <div key={i} className="item">
              {item.heading && <h3>{item.heading}</h3>}
              {item.lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
              {c.id === 'meds' && (
                <>
                  <label className="no-print">
                    {t.noteLabel}
                    <textarea
                      autoComplete="off"
                      value={meds[i]!.note}
                      onChange={(e) => onMeds(meds.map((m, j) => (j === i ? { ...m, note: e.target.value } : m)))}
                    />
                  </label>
                  {item.note && <p className="print-only">{t.note(item.note)}</p>}
                </>
              )}
            </div>
          ))}
          {c.id === 'risk' && (
            <p>
              <a href="https://muftiwp.gov.my" target="_blank" rel="noreferrer">
                {t.rulings} <span className="no-print">{s.education.newTab}</span>
              </a>
            </p>
          )}
          <button type="button" className="pill no-print" aria-label={`${t.copy}: ${c.title}`} onClick={() => copy(planText([c]))}>
            {t.copy}
          </button>
        </section>
      ))}
      <footer className="muted">
        <p>{s.disclaimer}</p>
        <p>
          {t.version} {contentVersion}. {t.reviewed}:{' '}
          {review.unreviewed ? t.notReviewed(review.unreviewed) : review.latest}.
        </p>
        {Object.values(s.sources).map((x) => (
          <p key={x}>{x}</p>
        ))}
      </footer>
      <p role="status" className="no-print">
        {status}
      </p>
      <div className="bar no-print">
        {controls}
        <button type="button" className="pill" onClick={() => copy(planText(cards))}>
          {t.copyAll}
        </button>
        <button type="button" className="next" onClick={() => window.print()}>
          {t.print}
        </button>
      </div>
    </>
  )
}
