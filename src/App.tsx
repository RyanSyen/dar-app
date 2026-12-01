import { type SubmitEvent, useEffect, useRef, useState } from 'react'
import { questions } from './content'
import type { DiabetesType } from './dose'
import { EducationView } from './EducationView'
import { GuideView } from './GuideView'
import { daysToRamadan, hijriDate } from './hijri'
import { Icon, type IconName } from './Icon'
import { MedsView } from './MedsView'
import { PlanView } from './PlanView'
import type { PlanMed } from './plan'
import { RiskView } from './RiskView'
import { type Answers, assessRisk } from './risk'
import { s } from './strings'

type Tab = keyof typeof s.nav
type Screen = Tab | 'about' | 'plan'
type Step = 0 | 1 | 2 | 3 // 0 is the welcome page

const TITLES: Record<Screen, string> = {
  home: s.appName,
  flow: s.welcome.title,
  risk: s.risk.title,
  guide: s.guide.title,
  meds: s.meds.title,
  education: s.education.title,
  about: s.about.title,
  plan: s.plan.title,
}
const STEP_TITLES = [s.welcome.title, s.risk.title, s.education.title, s.meds.title]
const ICONS: Record<Tab, IconName> = {
  home: 'home',
  flow: 'spark',
  risk: 'chart',
  guide: 'pill',
  meds: 'grid',
  education: 'info',
}
const HOME_TABS = ['risk', 'guide', 'meds', 'education'] as const
const NO_PATIENT = { name: '', ic: '' }

export function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const [planFrom, setPlanFrom] = useState<'flow' | 'meds'>('meds')
  const [step, setStep] = useState<Step>(0)
  const [answers, setAnswers] = useState<Answers>({})
  const [meds, setMeds] = useState<PlanMed[]>([])
  const [type, setType] = useState<DiabetesType | null>(null)
  const [education, setEducation] = useState<string[]>([])
  const [patient, setPatient] = useState(NO_PATIENT)
  // Changing this remounts the screens, so half-filled forms are cleared too.
  const [session, setSession] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const patientDialog = useRef<HTMLDialogElement>(null)
  const highDialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    window.scrollTo(0, 0)
    heading.current?.focus()
  }, [screen, step])

  function clear() {
    setAnswers({})
    setMeds([])
    setType(null)
    setEducation([])
    setPatient(NO_PATIENT)
    setStep(0)
    setSession((n) => n + 1)
  }

  function go(next: Screen) {
    if (screen === 'plan' || screen === 'flow') setPatient(NO_PATIENT)
    if (next === 'flow' && screen !== 'plan') clear()
    setScreen(next)
  }

  function openPlan(from: 'flow' | 'meds') {
    setPlanFrom(from)
    setScreen('plan')
  }

  function savePatient(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setPatient({ name: String(form.get('p1')).trim(), ic: String(form.get('p2')).trim() })
    e.currentTarget.reset()
    patientDialog.current?.close()
    setStep(1)
  }

  function nextStep() {
    if (step === 1 && assessRisk(questions, answers).band === 'high') highDialog.current?.showModal()
    else setStep((step + 1) as Step)
  }

  const inFlow = screen === 'flow'
  const title = inFlow ? STEP_TITLES[step] : TITLES[screen]
  const now = new Date()
  const hijri = screen === 'home' ? hijriDate(now) : undefined
  const days = screen === 'home' ? daysToRamadan(now) : undefined
  const homeButton = (
    <button type="button" className="round" onClick={() => go('home')}>
      <Icon name="home" />
      {s.nav.home}
    </button>
  )
  const backButton = (onClick: () => void) => (
    <button type="button" className="round" onClick={onClick}>
      <Icon name="back" />
      {s.flow.back}
    </button>
  )
  const medsView = (from: 'flow' | 'meds') => (
    <MedsView
      key={session}
      meds={meds}
      onMeds={setMeds}
      type={type}
      onType={setType}
      answers={answers}
      onPlan={() => openPlan(from)}
      controls={
        <>
          {homeButton}
          {from === 'flow' && backButton(() => setStep(2))}
        </>
      }
    />
  )

  return (
    <>
      <header className="no-print">
        <button
          type="button"
          className="text"
          onClick={() => {
            clear()
            setScreen('home')
          }}
        >
          {s.clear}
        </button>
        {inFlow && step > 0 && (
          <ol className="steps" aria-label={s.flow.step(step)}>
            {s.flow.steps.map((label, i) => (
              <li key={label} aria-current={step === i + 1 ? 'step' : undefined} className={step > i ? 'done' : undefined}>
                <span aria-hidden="true">{i + 1}</span>
                <small>{label}</small>
              </li>
            ))}
          </ol>
        )}
      </header>

      <main className={screen === 'home' || (inFlow && step === 0) ? 'centred' : undefined}>
        <div className="title">
          {inFlow && step === 0 && <Icon name="moon" />}
          <h1 ref={heading} tabIndex={-1} className={screen === 'home' ? 'wordmark' : undefined}>
            {title}
          </h1>
          {(screen === 'risk' || screen === 'plan' || screen === 'meds' || (inFlow && step > 0)) && <Icon name="spark" />}
        </div>

        {screen === 'home' && (
          <div className="home">
            <p>{s.tagline}</p>
            {HOME_TABS.map((tab) => (
              <button key={tab} type="button" className="navy" onClick={() => go(tab)}>
                {s.home.tabs[tab]}
              </button>
            ))}
            <button type="button" className="cta" onClick={() => go('flow')}>
              {s.home.start} <small>{s.home.startNote}</small>
            </button>
            <p className="dates">
              <strong>
                {s.home.today} {now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
              </strong>
              {hijri && <strong className="accent">{hijri}</strong>}
              {days !== undefined && <span>{s.home.weeks(days)}</span>}
              {hijri && <small>{s.home.calculated}</small>}
            </p>
            <button type="button" className="text" onClick={() => go('about')}>
              {s.home.about}
            </button>
          </div>
        )}

        {inFlow && step === 0 && (
          <>
            <p>{s.welcome.body}</p>
            <button type="button" className="go" onClick={() => patientDialog.current?.showModal()}>
              {s.welcome.go}
            </button>
            <div className="bar no-print end">{homeButton}</div>
          </>
        )}

        {(screen === 'risk' || (inFlow && step === 1)) && (
          <RiskView key={session} answers={answers} onChange={setAnswers} />
        )}
        {(screen === 'education' || (inFlow && step === 2)) && (
          <EducationView chosen={education} onChange={inFlow ? setEducation : undefined} />
        )}
        {inFlow && step === 3 && medsView('flow')}
        {screen === 'meds' && medsView('meds')}
        {screen === 'guide' && <GuideView />}
        {screen === 'plan' && (
          <PlanView
            answers={answers}
            meds={meds}
            onMeds={setMeds}
            type={type}
            patient={patient}
            education={education}
            controls={
              <>
                {homeButton}
                {backButton(() => go(planFrom))}
              </>
            }
          />
        )}
        {screen === 'about' && (
          <div className="card">
            <p>{s.about.body}</p>
            <p>{s.disclaimer}</p>
            {Object.values(s.sources).map((x) => (
              <p key={x}>{x}</p>
            ))}
          </div>
        )}

        {inFlow && (step === 1 || step === 2) && (
          <div className="bar no-print">
            {homeButton}
            {backButton(() => setStep((step - 1) as Step))}
            <button type="button" className="next" onClick={nextStep}>
              {s.flow.next[step]}
            </button>
          </div>
        )}
      </main>

      {['risk', 'guide', 'education', 'about'].includes(screen) && (
        <nav aria-label={s.navLabel} className="no-print">
          {(Object.keys(s.nav) as Tab[]).map((tab) => (
            <button key={tab} type="button" aria-current={screen === tab ? 'page' : undefined} onClick={() => go(tab)}>
              <Icon name={ICONS[tab]} />
              {s.nav[tab]}
            </button>
          ))}
        </nav>
      )}

      <dialog ref={patientDialog} aria-labelledby="patient-title">
        <form onSubmit={savePatient} autoComplete="off" className="grid">
          <h2 id="patient-title">{s.patient.title}</h2>
          <label>
            {s.patient.name}
            <input name="p1" autoComplete="off" />
          </label>
          <label>
            {s.patient.ic}
            <input name="p2" autoComplete="off" />
          </label>
          <details className="privacy">
            <summary>{s.patient.privacyTitle}</summary>
            <p>{s.patient.privacy}</p>
          </details>
          <button type="submit" className="ok">
            {s.patient.save}
          </button>
          <button
            type="button"
            className="text"
            onClick={(e) => {
              e.currentTarget.form?.reset()
              patientDialog.current?.close()
              setStep(1)
            }}
          >
            {s.patient.skip}
          </button>
        </form>
      </dialog>

      <dialog ref={highDialog} aria-labelledby="high-title" className="alert">
        <h2 id="high-title">{s.highRisk.title}</h2>
        <p>{s.highRisk.body}</p>
        <div className="row">
          <button
            type="button"
            onClick={() => {
              highDialog.current?.close()
              openPlan('flow')
            }}
          >
            {s.highRisk.yes}
          </button>
          <button
            type="button"
            onClick={() => {
              highDialog.current?.close()
              setStep(2)
            }}
          >
            {s.highRisk.no}
          </button>
        </div>
      </dialog>
    </>
  )
}
