import { type ReactNode, type SubmitEvent, useRef, useState } from 'react'
import { dose as data } from './content'
import type { DiabetesType, Drug } from './dose'
import { type PlanMed, typeConflict } from './plan'
import type { Answers } from './risk'
import { s } from './strings'

const t = s.meds
const CUSTOM = 'custom'
type Tab = keyof typeof t.tabs
const blank = { drug: '', name: '', dose: '', unit: '', frequency: '' }
const tabOf = (drug: Drug | undefined): Tab => (!drug ? 'custom' : drug.insulinRole ? 'insulin' : 'oral')

export function MedsView(props: {
  meds: PlanMed[]
  onMeds: (m: PlanMed[]) => void
  type: DiabetesType | null
  onType: (type: DiabetesType) => void
  answers: Answers
  onPlan: () => void
  controls: ReactNode
}) {
  const { meds, onMeds, type, onType, answers, onPlan, controls } = props
  const [form, setForm] = useState(blank)
  const [tab, setTab] = useState<Tab>('oral')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<number | null>(null)
  const sheet = useRef<HTMLDialogElement>(null)
  const custom = tab === 'custom'
  const drug = custom ? undefined : data.drugs.find((d) => d.id === form.drug)
  const conflict = type !== null && typeConflict(answers, type)
  const needType = meds.length > 0 && type === null
  const choices = data.drugs.filter(
    (d) => tabOf(d) === tab && d.name.toLowerCase().includes(search.trim().toLowerCase()),
  )

  function open(index: number | null) {
    const med = index === null ? null : meds[index]!
    setEditing(index)
    setError('')
    setSearch('')
    setForm(
      med ? { drug: med.drug, name: med.name, dose: String(med.dose), unit: med.unit, frequency: med.frequency } : blank,
    )
    setTab(med ? tabOf(data.drugs.find((d) => d.id === med.drug)) : 'oral')
    sheet.current?.showModal()
  }

  function switchTab(next: Tab) {
    setTab(next)
    setSearch('')
    setError('')
    setForm(blank)
  }

  function submit(e: SubmitEvent) {
    e.preventDefault()
    if (!custom && !drug) return setError(t.needDrug)
    const med: PlanMed = {
      drug: drug?.id ?? CUSTOM,
      name: drug?.name ?? form.name.trim(),
      dose: Number(form.dose),
      unit: drug?.unit ?? form.unit.trim(),
      frequency: form.frequency,
      // A changed medication must not keep the note written for the old one.
      note: '',
    }
    onMeds(editing === null ? [...meds, med] : meds.map((m, i) => (i === editing ? med : m)))
    sheet.current?.close()
  }

  return (
    <>
      <p>{t.intro}</p>
      <fieldset className="card">
        <legend>{t.typeLabel}</legend>
        {(Object.keys(t.types) as DiabetesType[]).map((k) => (
          <label key={k} className="inline">
            <input type="radio" name="type" checked={type === k} onChange={() => onType(k)} /> {t.types[k]}
          </label>
        ))}
        {conflict && (
          <p role="alert" className="error">
            {t.conflict}
          </p>
        )}
      </fieldset>

      <button type="button" className="add" onClick={() => open(null)}>
        <span aria-hidden="true">+</span>
        {t.add}
      </button>
      <ul className="plain" aria-label={t.list}>
        {meds.map((m, i) => {
          const label = `${m.name} ${m.dose} ${m.unit} ${m.frequency}`
          return (
            <li key={i} className="med">
              <div>
                <strong>{m.name}</strong>
                <div>
                  {m.dose} {m.unit} {m.frequency}
                </div>
                <small>{data.drugs.find((d) => d.id === m.drug)?.drugClass ?? t.tabs.custom}</small>
              </div>
              <div className="row">
                <button type="button" className="text" aria-label={`${t.edit} ${label}`} onClick={() => open(i)}>
                  {t.edit}
                </button>
                <button
                  type="button"
                  className="text"
                  aria-label={`${t.remove} ${label}`}
                  onClick={() => onMeds(meds.filter((_, j) => j !== i))}
                >
                  {t.remove}
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      {needType && <p role="status">{t.needType}</p>}

      <div className="bar no-print">
        {controls}
        <button type="button" className="next" disabled={conflict || needType} onClick={onPlan}>
          {t.plan}
        </button>
      </div>

      <dialog ref={sheet} aria-label={editing === null ? t.add : t.edit} className="sheet">
        <form onSubmit={submit} autoComplete="off">
          <div className="tabs" role="group" aria-label={t.kind}>
            {(Object.keys(t.tabs) as Tab[]).map((k) => (
              <button key={k} type="button" aria-pressed={tab === k} onClick={() => switchTab(k)}>
                {t.tabs[k]}
              </button>
            ))}
          </div>
          <div className="card grid">
            {custom ? (
              <label>
                {t.customName}
                <input
                  required
                  pattern=".*\S.*"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </label>
            ) : (
              <>
                <p className="chosen" role="status">
                  {drug ? drug.name : t.noneChosen}
                </p>
                <label>
                  {t.search}
                  <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
                </label>
              </>
            )}
            <div className="dose">
              <label>
                {drug?.unit ? `${t.dose} (${drug.unit})` : t.dose}
                <input
                  required
                  type="number"
                  min="0.001"
                  step="any"
                  value={form.dose}
                  onChange={(e) => setForm({ ...form, dose: e.target.value })}
                />
              </label>
              {drug && !drug.unit && (
                <label>
                  {t.unit}
                  <select required value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                    <option value="">{t.choose}</option>
                    <option>mg</option>
                    <option>mcg</option>
                  </select>
                </label>
              )}
              {custom && (
                <label>
                  {t.unit}
                  <input
                    required
                    pattern=".*\S.*"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  />
                </label>
              )}
              <label>
                {t.frequency}
                <select
                  required
                  value={form.frequency}
                  onChange={(e) => setForm({ ...form, frequency: e.target.value })}
                >
                  <option value="">{t.choose}</option>
                  {t.frequencies.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
            </div>
            {custom && <p>{t.customNote}</p>}
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
          </div>
          {!custom && (
            <div className="choices" role="group" aria-label={t.drug}>
              {choices.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={form.drug === d.id}
                  onClick={() => {
                    setError('')
                    setForm({ ...form, drug: d.id, unit: '' })
                  }}
                >
                  {d.name}
                </button>
              ))}
              {choices.length === 0 && <p>{t.noMatch}</p>}
            </div>
          )}
          <div className="actions">
            <button type="submit" className="ok">
              {t.ok}
            </button>
            <button type="button" className="text" onClick={() => sheet.current?.close()}>
              {t.cancel}
            </button>
          </div>
        </form>
      </dialog>
    </>
  )
}
