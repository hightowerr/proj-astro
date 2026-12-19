# pm-* skills rerun on ShowUp — verification, 2026-12-02

Fresh session. This run verifies the ten skills. It is not product work. Each skill was read from the vault (`$V/.claude/skills/pm-*/SKILL.md`) and followed literally, one at a time, in the order given. The only sources were this repository's `CONTEXT.md`, `docs/context/{project-overview,product-rules,roadmap,progress-tracker,current-issues}.md`, `docs/use-cases/`, `docs/requirements/` and `docs/loops/`. The run did not read `docs/shaping/pm-skills/` or the Outcome section of the vault's `showup.md`. It wrote nothing to the vault, and it never called `verdict-cache.py add`. Each upstream verdict was passed on as the line an earlier step printed in this session.

Subject: the Owner's own product, solo founder, kind of person **merchant**. Slug used: `showup`. `verdict-cache.py find showup <skill> --subject showup` returned "not fresh" for every pm-* skill, bps-define and di-map.

Defect classes: **A** step has no input on this product · **B** step contradicts another step or the template · **C** template field no step produces · **D** unfollowable by one agent in one session · **E** refusal that should have fired or fired wrongly · **F** hand-off between two skills that does not line up · **G** script output differs from the skill · **H** ambiguity that forced a guess.

---

## 1. pm-outcome

**(a) Verdict**

```
Outcome: stated · a merchant reaches a first booking within 20 minutes of registering ("Onboarding to first booking ≤ 20 minutes", project-overview §6 #10) · business outcome ≥60% trial-to-paid conversion · link assumed · goal performance · record not recorded · traction metrics 2 · outputs 7 deliverable groups · anti-patterns present 2 of 2 assessed
```

Run notes. The metric lines came from project-overview §6 (10 criteria) and §2 ("Under 3 minutes from landing page to registration"). Six were excluded as engineering limits: #3, #4, #5, #7, #8 and #9. The two traction metrics are slot-recovery fill ≥50% and the 3-minute funnel. The 7 output groups are the 7 scope sections of §3. The link is not assessed: no history yet. The conversion measure on the page says "Stripe subscription activation", but billing is Polar (CONTEXT.md). Polar cannot take real payments today (current-issues, launch blocker), so the business outcome cannot be observed at present.

**(b) Defects**

1. Step 1, **H**: "read the page and list every metric … verbatim, with its location". ShowUp has no single page, and its metrics sit across six files. The skill gives no rule for which file is "the page", and the stated-or-inferred column depends on that choice.
2. Step 1, **H**: the three exclusions are "a benchmark … an engineering limit … a population count". The roadmap carries decision tripwires and build triggers that fit none of them, such as "if step-4 skip rate exceeds 50 percent", "Build when merchant count exceeds ~50" and refund rate 10%/20%. Whether to list or exclude them was a guess.
3. Steps 1 and 6, **B**: step 1 excludes "an engineering limit". Step 6 then asks "does a health metric sit beside the outcome". ShowUp's only candidate health lines are "100% SMS/email delivery" and "Zero double-refunds", and step 1 already removed both. Step 6 therefore prints present.
4. Step 2, **H**: "Stated means the page states a product outcome." Project-overview labels these lines "Success Criteria" and never calls any of them an outcome. Typing #10 as a product outcome is the skill's inference on a stated line. Stated against implied candidate was a guess, and pm-opportunity-tree branches on that token.
5. Step 4, **D**: "Where the page already carries a number, ask how it was reached." The skill names nobody to ask and gives no print value for an unanswered question. The run printed how it was reached as [UNKNOWN], and flagged "performance goal set too early".

## 2. pm-interview-prep

**(a) Verdict**

```
Interview plan: merchant · 1 discovery on an existing product (Torres leads, no pitch, no commitment ask) · slice UK independent hair stylists and barbers at [UNKNOWN] (sliced) · scary question will a merchant ask their own clients for a deposit · scheduled, 10–15 min · 4 questions asked aloud, all passing the filter after rewrites · ask none, nothing offered · consent not needed · stop at no new information
```

Run notes. The three questions were agent-drafted, one pass. Questions 1 and 3 are named on the page and untested: the JTBD line "awkward conversations about deposits" and the Connect drop-off risk in the roadmap. The slice is UK because Connect is GB/GBP only (roadmap). Found by is [UNKNOWN]. Sourcing is weekly recruiting through the day-3 "value check-in" drip (progress-tracker). Desk research is [MISSING]. The chapter 5 anti-patterns print present 0 of 1 assessed.

**(b) Defects**

6. Step 1, **H**: "The ShowUp page calls its merchants' customer ties intimate, and says a hidden priority may feel like betrayal … will a barber charge a deposit to a regular?" No source in this repository says any of that; a grep for intimate, betray, regulars and loyal finds nothing. The procedure carries a reading of ShowUp from another page. Followed literally, it would supply the scary question from a source the run was told not to use. The run did not use it.
7. Step 0, **H**: the five cases do not cover a live product with no paying merchant and a trial on offer. The product is "live on showup.dev", but Polar cannot take payments and the only merchant is "~1". That could be case 1 or case 3. "Ask the user once" cannot be done in this run, so case 1 was a guess.
8. Step 3, **A**: "On an existing product with users, use Torres's continuous variant in place of all of this." The variant assumes a stream of users. ShowUp records "~1 merchant" (roadmap, dispute item), so a weekly recruiting mechanism yields nobody. No route covers too few users.
9. Step 2 and template, **A**: "A slice whose members cannot be found is not finished." The pages give no place where these merchants gather, and the template's Slice `where` field has no unknown value. The run printed [UNKNOWN] beside the flag "slice has no where".
10. Composition, **F**: "Read `pm-outcome` for the outcome the conversations serve." No field in the template holds it, so the `Outcome:` line from pm-outcome lands in no field of `Interview plan:`.

## 3. pm-interview-debrief

**(a) Verdict**

```
Interview evidence: cannot run — no conversation recorded
```

Run notes. No notes, transcript or recalled conversation exists in the sources. The 2026-11-06 "owner demo walkthrough" (work-log) records the Owner's own findings. It records nothing a person said. The refusal fired correctly.

**(b) Defects**

11. Step 0 against the template, **B**: step 0 says "One run covers one kind of person … named in the verdict line". The template's `| cannot run — …` alternatives come after the `<kind of person> ·` prefix. Whether the cannot-run line keeps the kind is unclear. The run dropped it.

## 4. pm-opportunity-tree

**(a) Verdict**

```
Tree: draft, opportunities inferred · root a merchant reaches a first booking within 20 minutes of registering (stated) · kind merchant · moments 3 · opportunities 3 (heard 0 / inferred 0 / assumed 3) · solutions under inferred nodes only 0 · solutions under no node 4 · anti-patterns present 2 of 6 assessed, chapter 6, before the fix · target I need my first client to book through my link · revise after 3 customer interviews
```

Run notes. The experience map is agent-drafted, one pass, narrow scope, with 11 nodes and 10 links, from registration to first booking. The three moments are sign up, set up the shop and get the first booking. Three nodes failed admission question 3 under this root and were left off. They are the Stripe setup cost, "I thought my calendar was being checked" and the silent skipped deposit. The reason is that the root counts any first booking, while the roadmap's Aha is the first *deposit-backed* booking. The 4 solutions under no node are onboarding steps 4/5, the setup checklist, the link-card consequence lines and the deposit field gated on Connect. The target was chosen on the company lens alone, and the chapter 7 anti-patterns print present 1 of 3.

**(b) Defects**

12. Step 1, **A**: "Set feature lists and roadmaps aside as input to the map … they are not the journey." On ShowUp the only journey facts are the demo findings, which sit in roadmap Parked and current-issues. Following the rule leaves no input for the map. The run used them.
13. Step 5, **H**: "Where no leaf has evidence on any lens, the target is none." Every node is assumed, but the company lens has page facts: "The link going live immediately is the fastest route to the Aha moment". Whether that counts as evidence decides between target none and a one-lens target. It was a guess.
14. Verdict template, **C**: the first token offers `draft, opportunities inferred` and has no value for a tree whose every node is assumed (heard 0 / inferred 0 / assumed 3). Step 3 produces that state, and the template cannot say it.

## 5. pm-assumptions

**(a) Verdict**

```
Assumptions: 12 assumptions in the register across 3 solutions · desirability 4 / viability 2 / feasibility 2 / usability 2 / ethical 2 · leap of faith a merchant's own clients will book online through the merchant's link instead of messaging the merchant · first to test a merchant's own clients will book online through the merchant's link instead of messaging the merchant (desirability) · shared by two or more solutions 9 · mode recovered after the fact · next pm-test-design
```

Run notes. Ideation was agent-drafted, one pass: 5 of the 15–20 ideas, vote not held. The three solutions are the shipped link card, a share prompt at the end of onboarding and a QR code at the counter. The chapter 8 anti-patterns print present 2 of 3, the chapter 9 anti-patterns present 1 of 4, and "too few assumptions" is present. Three assumptions have page evidence against them today. Polar cannot take payments, which bears on viability. Deposits are skipped silently before Connect (ethical). Customer messages carry no shop address (usability).

**(b) Defects**

15. Step 4, **H**: the worked example is "a barber will charge a deposit to a regular customer". It is the same ShowUp-specific reading as defect 6, and nothing in this repository supports it. A literal run is nudged toward that assumption.
16. Step 0, **H**: the mode is set "by what the subject has already committed to for this opportunity". The target was an assumed node that the tree created minutes earlier. Whether the shipped booking link is that opportunity's committed solution was a guess between "recovered after the fact" and "forward".

## 6. pm-test-design

**(a) Verdict**

```
Test: a merchant's own clients will book online through the merchant's link instead of messaging the merchant · rung one-question survey · hypothesis improve · pass [MISSING] of [MISSING] people · criteria fixed [MISSING] · planned [MISSING] people · counts · traffic gate not reached · consent not needed · kill switch named · waves run on this idea without a gain 0 of 5
```

Run notes. The test id is `clients-book-via-link`. Rung 1 asks merchants "Of your last ten bookings, how many did the client make without messaging you?". Data mining (rung 2) needs merchants with client traffic, and the pages record about one. The gate was not reached, so no script ran. Running `ab-readout.py` with `--help` shows flags that match steps 4 and 7 exactly. The chapter 10 anti-patterns print present 0 of 3 assessed.

**(b) Defects**

17. Step 4, **H**: "On ShowUp that route gave a concierge deposit with five merchants, or a fake door." This is a result from an earlier reading, written into the procedure. It points the rung choice at a specific answer before the run has looked at the facts.
18. Step 1 against the template, **B**: the guardrail is "the long-term measure that the goal must not be bought at the expense of … Take it from the product outcome in the `pm-outcome` verdict." The product outcome is by definition the leading, short-term measure, and the long-term one is the business outcome. On ShowUp the guardrail became "time to first booking", which is not long-term.
19. Step 3, **D**: "Stop at j or fewer of n, where j is a second count set now." The counts are the team's decision. Unlike steps elsewhere in the family, this step has no "agent-drafted, one pass" adaptation. The run either invents k, j and n or prints them [MISSING]. It printed [MISSING].
20. Step 2, **H**: "Where … the test uses personal data, the consent of the named gatekeeper is a precondition." A survey of adult merchants uses their personal data, yet nobody is a gatekeeper for adults who consent for themselves. Printing "not needed" was a guess.

## 7. pm-readout

**(a) Verdict**

```
Readout: cannot run — no measure collected: collect the one-question survey answers (k of n merchants) for test clients-book-via-link
```

Run notes. The survey has not run. No source records a measured value for any success criterion or any instrumented event. The Deferred Connect prompt events are logged, but no counts appear on the pages. "Analytics firing" is not a result. The refusal fired correctly.

**(b) Defects**: no defect found.

## 8. pm-prd

The feature is the next unshipped roadmap item: **Onboarding: Google Calendar and Stripe Connect as explicit steps (demo 2026-11-06)**. Every item above it is marked RESOLVED or MOVED.

**(a) Verdict**

```
PRD: ShowUp — onboarding steps for Google Calendar and Stripe Connect · altitude user · one page yes · unknown 1 · missing 1 · success metrics incomplete: supporting metrics, guardrails, baseline, review cadence · non-goals 1 · vague words 0 found in inputs · open questions 0 · hands off to Feature Loop SHAPE
```

Run notes. This is case b: an Owner build through the Feature Loop, so steps 5 and 6 print one line each and step 7 does not run. There are 5 must-haves: B1 plus U1–U4. Seven solution statements were handed down, including steps 4/5, the skip copy, the setup checklist and the calendar-connected flag. One Pending decision is open: mandatory or skippable, per step, owned by the Owner. The stated non-goal is "Do not: block the booking link on either step", and its reason is given. The quality pass failed 3 of 12 assessed: testable (B1 is not yet instrumented), relevant (U2 and U3: "Calendar … does not activate") and consistent (see defect 22). Seven questions: 3 of 4 passed, and question 7 was repaired. The unknown is the baseline. The missing is the company field.

**(b) Defects**

21. Step 3, **F**: "The `Tree:` line gives the target need, which is the problem statement." The fields are pm-opportunity-tree `Tree: … target` and pm-prd `Goal … target need`. The tree's target is "I need my first client to book through my link". The roadmap feature serves the needs the tree *left off*: Stripe setup cost, calendar belief and the silent deposit. The PRD is forced to print a problem statement for a different feature.
22. Steps 3 and 5, **F**: "Only the metric must come from the `Outcome:` line." The fields are pm-outcome `Outcome: <outcome text>` and pm-prd `Measurement` / primary metric. The roadmap item names its own measure, "signup to first deposit-backed booking", and the Outcome line gives "first booking ≤ 20 minutes". The PRD's measurement then contradicts its own business requirement B1. The step 8 consistency test catches the clash. Step 3 causes it.
23. Step 3, Context, **A**: the five fields are "the product, the company, the role, the stakeholders and the constraints". A solo own product has no company or stakeholder to name, and the template has no "none, solo" value, only [MISSING].
24. Step 8, **H**: "The scan is literal, and it reads requirement statements only." The roadmap item mixes requirement, rationale and description in one paragraph, for example "Calendar and Connect live in settings and are easy to miss". Classifying the sentences decides the count, 0 or 1, and was a guess.

## 9. pm-show-work

The request: "I want to add a loyalty points feature for merchants' regulars." It is the Owner's own idea.

**(a) Verdict**

```
Show work: a loyalty points feature for merchants' regulars · refused — no stakeholder
```

Run notes. Step 1's rule "A solo founder's own idea returns the verdict … refused — no stakeholder" fired before any work-backward. The run pointed to pm-opportunity-tree and pm-assumptions and stopped. The refusal is correct.

**(b) Defects**: no defect found.

## 10. pm-discovery-audit

**(a) Verdict**

```
Discovery: the Owner's own practice on ShowUp · definition 1 of 4 clauses met · trio one person · touchpoints none recorded · experiment maturity none · bottleneck one head (by construction, one person) · delivery against discovery the build trap, measured: UC-9 16/16 criteria and 106/106 anchored tests, Polar subscription 92/97 PASS, 164 work-log entries against 0 customer conversations recorded · one habit to start the first conversation with one prospective customer (a merchant), designed by pm-interview-prep
```

Run notes. Of the 9 family verdicts at this date, 6 are standing, 0 stale, 3 cannot run or refused, and 0 none. The 6 standing verdicts are from this session only, because the cache returned none for all nine. Mindsets: 2 traces of 5 assessed (outcome-oriented, and experimental from a `Test:` line that has not run). The anti-patterns print seen 0 of 0 assessed. Retrospective, agent-drafted: TC1 found the free-booking manage-link defect "that 107 passing tests could not", the 2026-11-06 demo found four UX gaps, and the Owner subscribing found that Polar cannot take payments. The earliest chain step for the first two is an unmoderated user test (pm-test-design rung 3) or a merchant conversation (pm-interview-prep).

**(b) Defects**

25. Step 1, **B**: "Where delivery counts are high and no clause is met, print the contrast as 'the build trap, measured'." Clause 4 is met only because pm-outcome typed an untracked success-criteria line as stated earlier today. Read literally, neither "the build trap" nor "in step" applies, and the template has no third value. The run printed the build trap and logs this as the defect. Without that override, the skill's "strongest finding" would be suppressed.
26. Steps 0, 3 and 7, **B**: verdicts that agent runs printed earlier in the same session count as practice. They count as standing artefacts (6 of 9), as mindset traces, and as "an opportunity … chosen", which turns off "does not apply: no discovery cycle yet". That contradicts the skill's own honesty line, "This skill audits the record". The audit ends up grading the skill runs, not the Owner's practice.
27. Step 3, **B**: the step says "A trace is a page fact or a sibling's verdict line, and either one counts." For visual, though, it accepts only "a tree … on the page or in `output/pm/<slug>-opportunity-tree.md`". A standing `Tree:` line does not count.
28. Step 8, **H**: "Where the subject has no customers yet …" ShowUp is live and has shops: 7 in production, including the Owner's `kicksnare`. None is a paying merchant. Choosing between "no customers yet" and "customers and no access" was a guess.
29. Step 0, **F**: test ids come "from the files `output/pm/<slug>-*-test-plan.md`". The fields are pm-test-design `add … --subject <slug>-<test-id>` and pm-discovery-audit step 0's test-id discovery. Without a persisted plan, the standing `Test:` line for `showup-clients-book-via-link` cannot be found, and pm-test-design counts as none.

---

## Across all ten

**Printed by two skills or more**

- Consent prints in pm-interview-prep (step 0), pm-assumptions (step 4, as an ethical assumption), pm-test-design (step 2, which holds the gate) and pm-readout (step 1, after the fact). Each states its own role, so no defect.
- The solo learning bottleneck: pm-interview-debrief step 6 prints "one head, by construction", and pm-discovery-audit step 6 prints "one head (by construction, one person)". The audit says this is a fact about team size and not a re-derivation. No defect, though two skills print the same fact.
- The leap of faith prints in pm-assumptions, again as an open risk in pm-prd, and is compared in pm-discovery-audit step 5. This is by design.
- The wave count prints in pm-test-design, and pm-readout increments it. This is by design.
- The chapter 5 anti-patterns are split cleanly, 1–3 to prep and 4–5 to debrief, with no overlap.
- The leaked ShowUp reading appears in three skills: pm-interview-prep step 1, pm-assumptions step 4 and pm-test-design step 4 (defects 6, 15, 17).

**Hand-offs, field for field**

| From → to | Field sent → field read | Lined up |
|---|---|---|
| pm-outcome → pm-interview-prep | `Outcome:` text → (no field) | No: defect 10 |
| pm-interview-prep → pm-interview-debrief | stage, slice, `ask` → step 0 stage/slice/currency | Yes. The three questions travel only in the persisted file, by design. Not exercised: debrief could not run |
| pm-interview-debrief → pm-opportunity-tree | `cannot run — no conversation recorded` → step 0 "a cannot run verdict" branch | Yes |
| pm-outcome → pm-opportunity-tree | status token + text → root and its source | Yes on the cache path. On the fallback, see defect 30 |
| pm-opportunity-tree → pm-assumptions | `target`, `root` → target opportunity, step 3.2 walk | Yes |
| pm-assumptions → pm-test-design | `first to test` (type) → assumption under test | Yes |
| pm-test-design → pm-readout | subject `<slug>-<test-id>`; `pass`, `criteria fixed`, `planned`, `level`, `consent`, wave count → step 0 | Yes, field for field. Not exercised: no result |
| pm-outcome / pm-opportunity-tree → pm-prd | `Outcome:` text → Measurement; `Tree:` target → Goal target need | No: defects 21, 22 |
| chain → pm-show-work | refused before any read | Not exercised |
| nine siblings → pm-discovery-audit | verdict lines → standing/stale/cannot run/none | Partly: defects 26, 29 |

**Cross-cutting defects**

30. Persisting in all ten, **F**: "After printing the verdict line, record it" (`verdict-cache.py add`) is mandatory, and every downstream read is `find`. A read-only verification run therefore gets "not fresh" every time. Every hand-off falls to the "user states" branch, which relabels upstream output as "stated by user, unchecked", "not verified by a tree" or "not taken from a register". The fallback also loses pm-outcome's stated/implied token. The cache path cannot be tested without writing to the vault.
31. Family, **H**: every skill reads "the subject page", and the argument hint points at a single `wiki/pipeline/projects/<slug>.md`. ShowUp's facts are spread across six files in a separate repository. The slug `showup` was a guess, and the script turned it into the ticker `SHOWUP`.

**Script check**: `ab-readout.py` subcommands and flags match pm-test-design steps 4/7 and pm-readout steps 2/7. No numeric run was reached. No defect found (class G: 0).

**Counts by class**: A 4 · B 6 · C 1 · D 2 · E 0 · F 5 · G 0 · H 13 — 31 defects.
