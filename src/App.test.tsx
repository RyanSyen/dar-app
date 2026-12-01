// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { App } from './App'
import { questions } from './content'

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const main = () => document.querySelector('main')!
const band = () => document.querySelector('.band')!.textContent!
const dialog = () => document.querySelector('dialog[open]')

// Answers from the current first question to the end, at score 0 unless overridden.
function answerAll(values: Record<string, number> = {}) {
  for (const q of questions) {
    const option = q.options.find((o) => o.value === (values[q.id] ?? 0))!
    const group = main().querySelector('[role=group]') as HTMLElement
    fireEvent.click(within(group).getByRole('button', { name: new RegExp(`^${option.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) }))
    if (q.select === 'many') click('Next')
  }
}

function startFlow(name?: string) {
  click(/Start full assessment/)
  click('Begin')
  if (!name) return click('Skip')
  fireEvent.change(screen.getByLabelText('Patient name'), { target: { value: name } })
  click('Save and continue')
}

beforeEach(() => {
  window.scrollTo = () => {}
  render(<App />)
})
afterEach(() => {
  cleanup()
})

describe('risk score', () => {
  it('shows Incomplete, not a band, before and after the first answer', () => {
    startFlow()
    expect(band()).toContain('Incomplete: 15 left')
    click(/^Yes/)
    expect(band()).toContain('Incomplete: 14 left')
    expect(band()).not.toMatch(/(low|moderate|high) risk/i)
  })

  it('adds several treatments', () => {
    click('Risk Stratification')
    questions.slice(0, questions.findIndex((q) => q.select === 'many')).forEach(() => click('Next'))
    click(/^Short acting insulin/)
    click(/^Standard basal insulin/)
    expect(band()).toContain('1.75')
    click(/^Short acting insulin/)
    expect(band()).toContain('Total score: 1 ')
  })

  it('asks for review when CGM lowers a 6.5-point factor', () => {
    startFlow()
    answerAll({ pregnancy: 6.5, monitoring: -0.5 })
    expect(band()).toContain('Clinician review required')
  })
})

describe('high-risk flow', () => {
  it('warns on leaving the risk step and can go to the final plan', () => {
    startFlow()
    answerAll({ pregnancy: 6.5 })
    expect(dialog()).toBeNull()
    click('Continue to education')
    expect(dialog()!.textContent).toContain('advised not to fast')
    click('Yes, go to final plan')
    expect(main().textContent).toContain('High risk (score 6.5)')
    expect(main().textContent).toContain('Advise against fasting')
  })

  it('can continue to education instead', () => {
    startFlow()
    answerAll({ pregnancy: 6.5 })
    click('Continue to education')
    click('No, continue')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Fasting education')
  })

  it('does not warn at low risk', () => {
    startFlow()
    answerAll()
    expect(band()).toContain('Low risk')
    click('Continue to education')
    expect(dialog()).toBeNull()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Fasting education')
  })
})

describe('education', () => {
  const toPlan = () => {
    click('Continue to medication')
    click('Make plan')
  }

  it('adds one chosen topic to the plan', () => {
    startFlow()
    click('Continue to education')
    click('Add to plan: Meal planning')
    toPlan()
    expect(main().textContent).toContain('Never skip sahur')
    expect(main().textContent).not.toContain('3.3 mmol/L')
  })

  it('adds and removes all topics', () => {
    startFlow()
    click('Continue to education')
    click('Add all to plan')
    click('Remove from plan: Meal planning')
    toPlan()
    expect(main().textContent).toContain('3.3 mmol/L')
    expect(main().textContent).not.toContain('Never skip sahur')
  })

  it('clears the choice for the next patient', () => {
    startFlow()
    click('Continue to education')
    click('Add all to plan')
    click('Clear patient data')
    startFlow()
    click('Continue to education')
    toPlan()
    expect(main().textContent).not.toContain('3.3 mmol/L')
  })
})

describe('medications', () => {
  const sheet = () => within(document.querySelector('dialog.sheet') as HTMLElement)
  const fill = (dose: string, frequency: string) => {
    fireEvent.change(sheet().getByLabelText(/^Dose/), { target: { value: dose } })
    fireEvent.change(sheet().getByLabelText('Frequency'), { target: { value: frequency } })
  }
  const ok = () => fireEvent.submit(document.querySelector('dialog.sheet form')!)
  const openSheet = () => {
    click('Medication Dosing Adjustment')
    click('Add medications')
  }

  it('adds from each tab and gives advice in the plan', () => {
    openSheet()
    click('Gliclazide (modified-release)')
    fill('60', 'OD')
    ok()
    click('Add medications')
    click('Insulin')
    click('Insulin glargine U100')
    fill('20', 'OD')
    ok()
    fireEvent.click(screen.getByLabelText('Type 2'))
    click('Make plan')
    expect(main().textContent).toContain('1. Gliclazide (modified-release) 60 mg OD')
    expect(main().textContent).toContain('2. Insulin glargine U100 20 U OD')
    expect(main().textContent).toContain('Take at bedtime or after iftar')
  })

  it('gives a custom medication no advice', () => {
    openSheet()
    click('Custom')
    fireEvent.change(sheet().getByLabelText('Name'), { target: { value: 'Other drug' } })
    fireEvent.change(sheet().getByLabelText('Unit'), { target: { value: 'mg' } })
    fill('5', 'OD')
    ok()
    fireEvent.click(screen.getByLabelText('Type 2'))
    click('Make plan')
    expect(main().textContent).toContain('1. Other drug 5 mg OD')
    expect(main().textContent).toContain('No recommendation, clinician review required')
  })

  it('asks for a medication when none is chosen', () => {
    openSheet()
    fill('5', 'OD')
    ok()
    expect(sheet().getByRole('alert').textContent).toContain('Choose a medication')
    expect(document.querySelectorAll('.med')).toHaveLength(0)
  })

  it('forgets the chosen drug when the tab changes', () => {
    openSheet()
    click('Metformin')
    click('Insulin')
    fill('5', 'OD')
    ok()
    expect(sheet().getByRole('alert')).toBeTruthy()
  })

  it('filters by search', () => {
    openSheet()
    fireEvent.change(sheet().getByLabelText('Search'), { target: { value: 'glipt' } })
    const names = sheet().getByRole('group', { name: 'Medication' }).textContent
    expect(names).toContain('Sitagliptin')
    expect(names).not.toContain('Metformin')
  })

  it('edits a medication and drops the old note', () => {
    openSheet()
    click('Acarbose')
    fill('50', 'TDS')
    ok()
    fireEvent.click(screen.getByLabelText('Type 2'))
    click('Make plan')
    fireEvent.change(screen.getByLabelText('New dose or notes'), { target: { value: 'old note' } })
    click('Back')
    click('Edit Acarbose 50 mg TDS')
    fill('100', 'TDS')
    ok()
    click('Make plan')
    expect(main().textContent).toContain('1. Acarbose 100 mg TDS')
    expect(main().textContent).not.toContain('old note')
  })

  it('blocks the plan until the type is chosen', () => {
    openSheet()
    click('Acarbose')
    fill('50', 'TDS')
    ok()
    expect((screen.getByRole('button', { name: 'Make plan' }) as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('patient details', () => {
  it('appear on the plan and are gone after leaving it', () => {
    startFlow('TEST PATIENT')
    answerAll({ pregnancy: 6.5 })
    click('Continue to education')
    click('Yes, go to final plan')
    expect(main().textContent).toContain('TEST PATIENT')
    click('Home')
    click('Medication Dosing Adjustment')
    click('Make plan')
    expect(document.body.textContent).not.toContain('TEST PATIENT')
  })

  it('are gone after leaving the flow early', () => {
    startFlow('TEST PATIENT')
    click('Home')
    click('Medication Dosing Adjustment')
    click('Make plan')
    expect(document.body.textContent).not.toContain('TEST PATIENT')
  })

  it('are never stored', () => {
    startFlow('TEST PATIENT')
    expect([localStorage.length, sessionStorage.length]).toEqual([0, 0])
    expect(location.href).not.toContain('TEST')
  })
})
