# Build prompt: DaRApp (Diabetes & Ramadan) clone

Paste everything below the line into the coding agent.

---

Rebuild DaRApp (https://diabatesandramadhan.web.app/), a Ramadan fasting decision-support
web app for healthcare providers in Malaysia. I have stated that UPM has given written
permission to reproduce it. Match its features, flow and look, except where this prompt
says otherwise.

## Before you code

For now use a placeholder name, no logos, original text and no DaRApp images. I have stated that the
permission covers the interface design, so follow the Look section.

Still needed from me, before copying any DaRApp content:

1. The permission document. Put a copy or reference in `PERMISSION.md`. Keep to its scope:
   interface, text, images, algorithms, logos, redistribution, commercial use.
2. Images to use. The DaRApp source code and rule tables are not available, so build from
   this prompt and the sources.
3. The name and logos to show. Do not show UPM or Ministry of Health marks unless the
   permission covers each one.

Keep the attribution and disclaimer page unless the permission says to change it. Permission
from UPM does not cover third-party material: do not use Product Sans (use a licensed
substitute), and confirm rights for photos, meal-plate graphics and guideline tables.

## Clinical rule

Never invent, infer or fill in clinical content. Every score, cut-off and dose statement
needs a source and page, or supplied DaRApp rule data. Anything missing is marked
`UNVERIFIED` and listed in `OPEN_QUESTIONS.md`. A clinician must sign off all of it before
patient use. Do not resolve conflicts between sources yourself; list them.

Sources:
- 2026 IDF-DAR risk calculator, Afandi et al., doi.org/10.1055/s-0045-1813010
- https://www.idf.org/media/uploads/2022/12/IDF_DaR_Practical_Guidelines_2021_web.pdf
  (all rights reserved: take nothing from it without IDF's written permission)
- https://mems.my/wp-content/uploads/2021/03/CPG-T2DM_6th-Edition-2020_210226.pdf
- https://mems.my/wp-content/uploads/2019/07/Practical-Guide-to-Diabetes-Management-in-Ramadan.pdf
- Rulings: link to muftiwp.gov.my; do not restate rulings without approval.

## Stack

React, TypeScript, Vite, Vitest. Static output. No backend, login, analytics or AI calls.
Clinical content lives in validated JSON under `/clinical`:
every scored option and dose rule carries `source`, `page`, `status` (`UNVERIFIED` or `REVIEWED`),
and once reviewed `reviewer` and `date`.
Scoring and plan logic are pure functions separate from the UI.

## Look

- Pale lilac-white page, single centred column about 440 px wide on desktop. The dose guide
  page is wider, with a gradient banner and a pill illustration.
- Navy-to-black pill buttons; one navy, magenta and lavender gradient call to action;
  taupe score badges and accents; white rounded cards with soft shadows.
- Risk badge: green for low, red for high. Moderate was not seen in DaRApp; the paper
  uses orange.
- Floating black rounded bottom nav with six tabs: Home, Generate Plan, Risk
  Stratification, Dose Guide, Dose Adjustment, Fasting Info. Hidden inside the guided flow,
  which uses home, back and next controls and a 1-2-3 stepper.

## Screens

**Home.** Logo, subtitle, buttons for Risk Stratification, Medication Dosing Guide,
Medication Dosing Adjustment, Fasting Education, the main button "Lets prepare our patient
for fasting / Run Full Analysis", and a line alternating between today's Gregorian and Hijri
dates and a countdown to Ramadan. Link to About this app (disclaimer, team, copyright).
Label calculated Hijri dates as estimates.

**Guided flow.**
1. Welcome page with "Let's Go!".
2. Dialog: optional Patient Name and IC Number for the printed plan, an expandable privacy
   disclaimer, Save & Proceed, and Skip.
3. Step 1 Risk. Step 2 Fasting education. Step 3 Medication adjustment. Then Suggested plan.

**Risk calculator.** One question per card with score badges, Back, Next, Reset, running total
and band. Selecting a single-choice answer moves on. At high risk, show a "Jump to result"
button and, on leaving the step, a "High Risk Alert!" dialog saying high-risk patients are
advised not to fast, with "Yes, go to final plan" and "No".

Values are from Figure 1 of the 2026 paper (CC BY 4.0), in DaRApp's question order. Question 9 is
"select all that are relevant"; the total is the sum. Conflicts are in `OPEN_QUESTIONS.md`.

| # | Question | Options (score) |
|---|---|---|
| 1 | Pregnancy with any type of diabetes | Yes 6.5 (DaRApp adds No 0) |
| 2 | Type of diabetes | Type 1 or LADA 1, Type 2 or any other 0 |
| 3 | Cognition, frailty, age | Impaired cognition 6.5, advanced frailty 6.5, mild to moderate frailty 4, age >70 with no home support 1, normal cognition and no frailty 0 |
| 4 | Hypoglycaemia | Impaired awareness 6.5, severe in last 4 weeks 5, more than once daily 4, 6-7/week 3, 3-5/week 2, 1-2/week 1, <1/week 0.5, none in last 4 weeks 0 |
| 5a | Nephropathy, eGFR mL/min | <30 6.5, 30-45 4, 45-60 2, >60 0 |
| 5b | Neuropathy, foot, retinopathy | 3, 2, 1 or 0 complications: 3, 2, 1, 0 |
| 6 | Macrovascular disease | Unstable 6.5, stable 2, none 0 |
| 7 | Physical labour | High 4, moderate 2, low 0 |
| 8 | DKA or HHS | Last month 3.5, last 2-3 months 2, last 4-6 months 1, none in last 6 months 0 |
| 9 | Treatment | Multiple daily premixed 2, once daily premixed 1.5, open-loop pump 1.5, automated insulin delivery 1, standard basal (NPH, detemir, glargine 100) 1, ultra-long basal (glargine 300, degludec) 0.75, short-acting insulin 0.75, glibenclamide or glipizide 0.75, modern SU (gliclazide, gliclazide MR, glimepiride) or repaglinide 0.5, two or more drugs excluding insulin or SU 0.25, nutrition only or monotherapy excluding insulin or SU 0 |
| 10 | Glucose monitoring | Not done 2, suboptimal 1, as indicated 0, any CGM -0.5 |
| 11 | Duration | >20 years 1, 10-20 0.5, <10 0 |
| 12 | HbA1c | >9% 1, 7.5-9% 0.5, <7.5% 0 |
| 13 | Fasting-focused education | No 1, Yes 0 |
| 14 | Fasting hours | 16 hours or more 1, under 16 hours 0 |

Bands (Figure 2): low 0-3, moderate 3.25-6, high above 6. Advice per band is in Figure 3.

**Dose guide.** Dropdown: Summary, Biguanides [Metformin], Sulphonylureas, DPP-4i, SGLT2-i,
Meglitinides, Alpha-glucosidase inhibitors, Thiazolidinediones, Basal Bolus, Basal Insulin
Only, Premixed Insulin OD, Premixed Insulin BD, GLP-1 RA, GIP/GLP-1 RA. Each page groups drugs
with Sahur and Iftar advice, Notes and References. Only the Sulphonylureas page was viewed.

**Dose adjustment.** Add-medication sheet with three tabs, search, dose, unit and frequency.
Frequency options depend on the drug (gliclazide MR offers OD only). Each saved drug is a card
with dose, class, edit and remove.
- OGLDs / Injectable: metformin, metformin XR, gliclazide, gliclazide MR, glimepiride,
  glipizide, glibenclamide, sitagliptin, vildagliptin, linagliptin, saxagliptin,
  empagliflozin, dapagliflozin, canagliflozin, luseogliflozin, ertugliflozin, pioglitazone,
  rosiglitazone, acarbose, repaglinide, nateglinide, oral semaglutide, exenatide,
  liraglutide, dulaglutide, SC semaglutide, lixisenatide, tirzepatide, custom.
- Insulin: aspart, lispro, glulisine, regular, NPH, glargine U100, glargine U300, detemir,
  degludec, premixed 30/70, glargine/lixisenatide, aspart mix 30, degludec/aspart,
  lispro mix 25, lispro mix 50.
- Custom: free text with unit. Give no automated advice for these.

**Suggested plan.** Cards: Risk profile (band, medical and religious recommendation),
education items added by the user, Medication adjustment (drug as entered, advice text, editable
"New dose" notes for the clinician), Post-Ramadan follow-up. Each card has Copy text; the page
has Copy All and Print PDF. Use the browser print dialog. Observed behaviour: advice is
qualitative (gliclazide MR 60 mg OD gave "take at iftar, may need to reduce dose") and the clinician
enters the new dose. Do not calculate doses unless a reviewed rule says to. Other drugs, insulin
and combinations were not tested.

**Fasting education.** Standalone: Islamic Ruling on Fasting, Meal Planning, Physical Activity,
SMBG, Breaking Fast, Special Population; check for more below the fold. In the flow: cards for
meal planning, physical activity, SMBG and when to break the fast, with "Tap for more",
"Add to my plan" and "Add all to my plan".

## Change these on purpose

- The original shows "Low Risk" before anything is answered and lets users skip questions.
  Show "Incomplete" until every question is answered, and block the plan's risk band until then.
- Keep name and IC in memory only. Never in storage, URLs, logs or analytics. Clear on reset
  and after leaving the plan. Keep the app disclaimer accurate to this.
- Invalid or missing dose, or no reviewed rule: show "No recommendation, clinician review
  required". Check that injectable units (mg or mcg) are right per drug.
- Show the provider-only disclaimer, content version and review date on every printed plan.
- Real DOM text, WCAG 2.2 AA, full keyboard use, works at 360 px. Use English now with
  externalised strings.
- Production builds fail while any rule is `UNVERIFIED`.

## Tests

Every score option, band boundary and dose rule, plus missing input, multi-select in Q9, the
negative score in Q10, and the high-risk flow. Each rule test cites its source.

## Order: stop for my approval after each

1. Permission, sources, `OPEN_QUESTIONS.md`, JSON schemas.
2. Risk data, engine, tests.
3. Dose data, engine, tests.
4. UI and plan. (Steps 1-5 were built on 2026-12-01; clinician review is still open.)
5. Education, accessibility, production build.

At each stop, list what is unverified and what differs from the original.
