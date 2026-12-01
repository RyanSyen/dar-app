# Open questions

## For the project owner

Decided 2026-12-01: placeholder name, no logos, original text and no DaRApp images. Later that day the
owner stated that UPM's permission covers the interface design, so the styling now follows DaRApp.

1. Permission document and its scope. UPM's permission, and that it covers the interface design, were stated in chat on 2026-12-01; the document has not been seen.
2. Final app name and logos. Does the permission cover UPM and Ministry of Health marks?
3. Final images: use DaRApp's, or replace them?
4. Which clinician signs off the rules?
5. "Jump to result" at high risk conflicts with showing no band until every question is answered. The engine gives no band while incomplete. Keep the early exit? Answer together with clinician question 10.
6. Religious guidance: the plan links to muftiwp.gov.my and does not restate rulings. DaRApp shows a religious recommendation per band. Approve that text?
7. Copied text leaves out the patient name and IC number. They appear only on the printed plan. Keep?

DaRApp source code and rule tables: not available (answered 2026-12-01).

## For the clinician

Conflicts or gaps within S1 (see `SOURCES.md`), or between S1 and DaRApp. None are resolved here.

1. Frailty: S1 text gives mild 2.5, moderate 4, advanced 6.5. S1 Figure 1 and DaRApp give "mild to moderate" 4.
2. HbA1c of exactly 9%: Figure 1 has 7.5-9% (0.5) and >9% (1). An S1 table gives cut-offs of >=7.5% and >=9%.
3. eGFR of exactly 45 falls in both 30-45 and 45-60. Should exactly 60 score 2?
4. A total below 0 is possible (CGM -0.5, everything else 0). The low band is printed as 0-3.
5. Treatment is "select all that are relevant" and the total is a sum. Is "nutrition only or monotherapy" exclusive? Which insulin options may be combined?
6. More than one hypoglycaemia or frailty option can apply to one patient. Use the highest, or sum them?
7. No rule for unanswered questions was found. The clone shows "Incomplete".
8. High-risk wording: S1 Figure 3 says fasting is "probably unsafe"; S1 text and DaRApp say "unsafe".
9. S1 Figure 1 lists only "Yes" for pregnancy. DaRApp adds "No" at 0.
10. CGM (-0.5) can bring a 6.5-point factor down to 6, which Figure 2 calls moderate. S1 text says pregnancy is classified as high risk. This affects all six 6.5-point options: pregnancy, advanced frailty, impaired cognition, impaired hypoglycaemia awareness, eGFR <30, unstable macrovascular disease. The engine gives no band and flags `high-factor-offset`.

How the engine treats the others for now: frailty uses Figure 1 (4); a total below 0 gives no band
and flags `below-zero`; all selected treatments are summed; hypoglycaemia and frailty take one answer.

The printed step from 3 to 3.25 is not a gap: every score is a multiple of 0.25.

### Dose advice

S3 is the Malaysian CPG and S4 the Practical Guide. Where following one would break the other, the
engine shows both and gives no recommendation (`sources-differ`).

11. Metformin three times daily: S4 splits two thirds iftar, one third sahur; S3 says no change for all metformin. Is S4's split of the total daily dose?
12. Metformin extended-release: S4 says full dose at iftar; S3 says no change.
13. DPP-4 inhibitors: S4 says no change; S3 says switch timing to iftar. How does that apply to twice-daily vildagliptin?
14. Thiazolidinediones: S4 says none at sahur; S3 says no change.
15. Mealtime insulin with basal, type 2: S4 uses the usual doses; S3 adjusts to carbohydrate intake.
16. No rule found for: glipizide, oral semaglutide, tirzepatide, degludec/aspart, glargine/lixisenatide, premixed three times daily, bolus insulin alone, other insulin mixtures.
17. Class advice was applied to drugs not named on the pages read, including newer ones: ertugliflozin, luseogliflozin, rosiglitazone, nateglinide, SC semaglutide, glargine U300, degludec and the analogue premixes. S3 and S4 are older than some of these. Accept?
18. Type 1: only premixed twice daily and basal bolus have a rule. Other types, including gestational diabetes, have none. The calculator puts "any other type" with type 2, so the plan must ask for the type separately.
19. Insulin with a sulphonylurea, kidney function and the risk band do not change any dose advice. Should they?
20. Maximum doses have no source, so the engine only rejects zero, negative or non-numeric doses.
21. Units for GLP-1 and tirzepatide injections have no source here; the clinician picks the unit.
22. Frequencies offered per drug have no source, apart from gliclazide MR once daily in DaRApp.
23. When to break the fast: S3 and S4 agree on <3.3 mmol/L at any time, <3.9 in the first few hours and >16.7. DaRApp uses <4.0. The app uses S3 and S4.
24. Cross-check: the plan blocks type 1 with type 2 mismatches between the risk score and the medication step. LADA counts as type 1 in the score.
25. The plan still lists medication advice for high-risk patients, as DaRApp did. Keep?

### Education

26. Glucose monitoring on oral drugs: S3 Table 6-4 gives fixed times, S4 says when symptomatic. Left out of the app.
27. Glucose monitoring on basal insulin: S3 gives three times a day; S4 gives a fuller schedule for all insulin. Left out.
28. Special populations has only two items (pregnancy, kidney injury). S4 page 12 puts pregnancy and dialysis at "very high risk" on an older scale, which bears on question 10.
29. S4 also covers blood pressure drugs, diuretics and practice fasting (page 16). Not included.
30. S4 says a finger prick or insulin injection does not break the fast. Left out as a ruling; it is for the Mufti links.
31. Many DaRApp education articles were not viewed, so topics may be missing. No images are used.

## Not yet known

- Whether a newer S3 or S4 exists. S2's dose chapters.
- DaRApp's moderate-risk screens, PDF layout and standalone education articles.
- Whether Malaysia regulates this software as a medical device.
