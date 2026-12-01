import { useEffect, useRef, useState } from 'react'
import { questions } from './content'
import { type Answers, assessRisk, type Question } from './risk'
import { s } from './strings'

const t = s.risk

export function RiskView({ answers, onChange }: { answers: Answers; onChange: (a: Answers) => void }) {
  const [index, setIndex] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const shown = useRef(index)
  // The answer button just used is gone, so move focus to the new question.
  useEffect(() => {
    if (shown.current !== index) heading.current?.focus()
    shown.current = index
  }, [index])
  const q = questions[index]!
  const picked = answers[q.id] ?? []
  const risk = assessRisk(questions, answers)
  const last = questions.length - 1
  const nextMissing = questions.findIndex((x) => risk.missing.includes(x.id))

  function pick(question: Question, id: string) {
    if (question.select === 'many') {
      const next = picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id]
      onChange({ ...answers, [question.id]: next })
      return
    }
    onChange({ ...answers, [question.id]: [id] })
    if (index < last) setIndex(index + 1)
  }

  const band = risk.band
  const label = band ? s.plan.bands[band] : risk.missing.length ? t.incomplete(risk.missing.length) : t.review

  return (
    <>
      <p>{t.intro}</p>
      <section className="card question">
      <p className="muted">{t.question(index + 1, questions.length)}</p>
      <div role="group" aria-labelledby="question">
        <h2 id="question" ref={heading} tabIndex={-1}>
          {q.label}
        </h2>
        {q.select === 'many' && <p>{t.many}</p>}
        {q.options.map((o) => (
          <button
            key={o.id}
            type="button"
            className="option"
            aria-pressed={picked.includes(o.id)}
            onClick={() => pick(q, o.id)}
          >
            <span>{o.label}</span>{' '}
            <span className="score">{o.value}</span>
          </button>
        ))}
      </div>
      <div className="foot">
        <button
          type="button"
          className="text"
          onClick={() => {
            onChange({})
            setIndex(0)
          }}
        >
          {t.reset}
        </button>
        <p className={`band ${band ?? 'none'}`} role="status">
          {t.score}: <strong className="total">{risk.total}</strong> <strong className="badge">{label}</strong>
        </p>
      </div>
      {risk.review.map((r) => (
        <p key={r}>{s.plan.reviews[r]}</p>
      ))}
      <div className="row between">
        <button type="button" className="plainnav" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          {t.back}
        </button>
        <button type="button" className="plainnav" disabled={index === last} onClick={() => setIndex(index + 1)}>
          {t.next}
        </button>
        {index === last && nextMissing >= 0 && (
          <button type="button" onClick={() => setIndex(nextMissing)}>
            {t.unanswered}
          </button>
        )}
      </div>
      </section>
      <p className="muted">{t.source}</p>
    </>
  )
}
