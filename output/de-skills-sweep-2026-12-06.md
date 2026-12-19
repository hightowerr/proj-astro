# de-* family sweep on ShowUp, 2026-12-06

I ran all ten Disciplined Entrepreneurship skills on ShowUp, one after another, in chain order. Each skill was read from the vault (`$V/.claude/skills/de-*/SKILL.md`) and followed literally. The hub went first, because its fan-out has to fire before any customer step. The nine leaves followed, and each leaf received the verdict lines printed before it. The hub's sweep and route close the report.

**Sources read:** `CONTEXT.md`, `README.md`, `docs/context/project-overview.md`, `docs/context/roadmap.md`, `docs/context/progress-tracker.md` (current state), `docs/context/current-issues.md` (grepped for billing, merchants and blockers), `docs/shaping/services-page/scout/04-competitor-intel.md`, `src/components/landing/pricing-section.tsx` and `src/app/app/billing/subscribe/pricing-card.tsx` (live price), `output/pm-skills-rerun-2026-12-02.md`, and from the vault `wiki/pipeline/projects/showup.md` and `wiki/synthesis/showup-cross-vertical-reliability-aggregation.md`. `docs/business/starter-prompt.md` is boilerplate for a todo app, so I discarded it.

**Cache:** `verdict-cache.py find showup <skill> --subject showup` returned "not fresh" for every de-* skill, for `interviewmath-size`, `interviewmath-ltv`, `pm-interview-prep`, `pm-interview-debrief`, `pm-test-design`, `7powers-benefit-barrier` and `cvc-grow`. The 2026-12-02 pm-* verdicts exist only in `output/pm-skills-rerun-2026-12-02.md`. That run never cached them, so the de-* skills could not fold them and treated them as page evidence instead.

**Consent:** `de-canvas` calls at most one leaf, and only after the Owner agrees. Here the Owner asked for the whole family, so each leaf ran on request as its own skill, not as a `de-canvas` call. Two leaves have a call of their own. `de-core` ran the `7powers-benefit-barrier` test on its single candidate. `de-mvbp` and `de-expand` reached no call, because their gates stopped first.

---

## The answer in five lines

1. **ShowUp passes the pre-gate as an innovation-driven enterprise, but only just.** It is a UK-wide SaaS with tradable jobs, closely held by one founder. Its growth shape is unrecorded.
2. **Only 1 of the 26 units is evidenced** (Step 15, the business model). Fifteen are partial and ten are empty. None of the eight Canvas boxes is filled.
3. **The steps were run backwards.** The product, the price and the cross-vertical vision were all built before any beachhead (Step 2), quantified value (Step 8) or next-ten list (Step 9). There are 0 paying customers, 0 customer conversations and 0 named prospects.
4. **No minimum viable business product exists, because condition two fails outright:** no merchant can pay today. Polar denied payment access on 2026-12-02, and the Stripe Billing replacement is recorded as done in `CONTEXT.md` but as still in shaping in `current-issues.md`.
5. **The weakest step is Step 1, market segmentation**, owned by `de-beachhead`. It waits on primary market research with the five shortlisted trades, and `pm-interview-prep` designs those conversations. The raison d'être (Step 0) is also owed, and only the Owner can write it.

---

## 1. de-canvas — pre-gate, sides and Step 0 (hub, first pass)

**Pre-gate:** innovation-driven enterprise · market regional or global (UK-wide self-serve web, with "UK first, then expand" on the synthesis page) · ownership closely held, solo, no equity sold on record (the SME side) · growth [UNKNOWN] · jobs tradable (software sold beyond any one locality)

**Innovation product:** invention = reliability scoring plus tier-priced deposits plus automated slot recovery, a combination of a product and a business model · commercialization = self-serve SaaS at £49 a month plus a 50p fee per deposit, live at showup.dev · **non-zero but thin:** the commercialization exists as a live page with no buyer, and since 2026-12-02 it has had no working checkout.

**Sides:** 2
- **Merchant:** the independent stylist, barber or trainer who owns the diary and keeps the takings. Pays ShowUp. The harder side, because there are 0 paying merchants and every end-customer arrives through a merchant's link.
- **End-customer:** the person booking with that merchant. Pays a deposit to the merchant, not to ShowUp, and is a required participant: the deposit flow fails if they refuse it.

**Kind of multi-sidedness:** neither of the skill's two kinds. End-customers are not a separate market (exclusion #7: no marketplace, and they never choose ShowUp). They are also not roles inside the buying organisation, because they are the merchant's own customers. I read it as one market plus a non-buying participant side. That side would become a separate market only if the cross-vertical score ships (Phase 2). Defect D1.

**Labels converted from an organisation:** "service businesses" (`CONTEXT.md`, `project-overview` §1) became the merchant as a person. **Recorded on the pages:** yes, as "two distinct customer lifecycles" in `CONTEXT.md`, but never as market sides.

**Step 0 start checks**
- **Catalyst: an idea.** Drafted here, because no page says it in one sentence: "Service businesses lose income when booked clients do not turn up, and a deposit sized to each client's own record could stop it."
- **Raison d'être: [MISSING].** The pages carry a tagline ("Stop losing money to no-shows"), a commercial proposition and a project number (#2 of 50), but no purpose above profit. That is a finding on a product already in production.
- **Commitment: 0 of 8 recorded.** The pages are silent on all eight items. That is not evidence that the founder fails them (defect D3).
- **Pull or push: technology push.** 23 features and 481+ PASS were shipped against 0 recorded customer conversations (pm-discovery-audit, 2026-12-02). Founders: solo, the Owner, which is a flag and not a fault. First question ("what can I do well that I would love to do for an extended period"): unanswered.

---

## 2. de-beachhead — Steps 1, 2 (and 4 read)

```
Beachhead: UK independent hair stylists and barbers, provisional — read from page signals, not chosen from research · conditions 0 of 3 hold (3 [UNKNOWN]) · watering hole none · shortlist 5 of 4 to 10 · re-segmentation 1 pass, conditions still [UNKNOWN] · size [MISSING] · ten-customer gate fires at 0 of 10 · deselected 3 · next de-persona
Hands on: UK independent hair stylists and barbers, side merchant (1 of 2, harder side first), end user as people: the stylist or barber who owns the diary and the takings → de-persona (Step 3)
```

**Run notes**
- **First Commandment: 0 paying customers.** There are 7 production shops. `kicksnare` is the Owner's own shop and got through checkout with a 100% discount code.
- **Brainstorm, agent-drafted in one pass:** 7 candidates (`project-overview` §2): hair stylists, barbers, beauty salons, spas, massage studios, health clinics and personal trainers. The wider room conversation is still owed by the Owner.
- **Pitfalls:**
  - *Selling to everyone:* present. Seven trades are targeted at once, `mcc-mapping.ts` maps each business type, and the templates are deliberately trade-neutral.
  - *Abstract paying customer:* present. The success criteria (≥5 trials a month, ≥60% trial-to-paid) were set without a customer.
  - *Small percentage of a big market:* not assessed, because no page carries a market figure.
- **Off the island:**
  - Spas (whole product): one user, one shop and one Connect account, with no multi-therapist resources.
  - Health clinics (execution): health data would void the page's "Regulatory status: None".
- **Personal filter:** [UNKNOWN] for every segment. No page says which trade the founder would serve for years.
- **The eight questions:** whole product today is "yes" for solo operators, with live deposits and refunds proved by TC6 on 2026-11-19. Leverage is "yes" as a page claim (the cross-vertical synthesis). The other six answers are [UNKNOWN] for all five segments.
- **The matrix:** 0 of 75 cells come from primary market research. The pages describe all five trades in one undifferentiated paragraph, so no cell separates one segment from another. Research owed: at least a few weeks of conversations.
- **The selection is provisional.** Choosing "exactly one" from an all-[UNKNOWN] matrix has no rule (defect D6). I took the page's own implicit default as a labelled first draft:
  - MCC 7241 (barber and beauty shops) was hard-coded before 2026-07-06.
  - The test shops are named `trimz` and `haircuts`.
  - The pm-interview-prep slice was the same.
- **Deselected:** beauty salons, massage therapists and personal trainers.
- **The chosen label is still two trades.** Pass 1 cuts it to one trade, and only research can say which, so all three conditions stay [UNKNOWN] and no watering hole is named on any page.
- **Investor ambition:** none raised.

---

## 3. de-persona — Steps 3, 5, 9

```
Persona: [MISSING] — no real merchant to name; found by primary research with the trade de-beachhead settles · profile 2 of 6, 4 [UNKNOWN] · side merchant of 2, harder side · person test rewritten · forced ranking not run · criteria ranked 0 · anti-Persona named · next ten 0 of 10, homogeneity [UNKNOWN] · switch keep, no percentage computed · Hands on: [MISSING] Persona and criteria → de-use-case
```

**Run notes**
- **The profile is page-sourced.**
  - Psychographics: "financial control", "protect income", "awkward conversations about deposits".
  - Fears: lost takings, the deposit conversation, manual chasing and double-booking, all unranked.
  - Demographics, proxy product, watering holes and a day in the life: [UNKNOWN].
  - **The proxy product is the most expensive gap.** No page says what a target merchant uses today: a paper diary, Instagram DMs, or another booking tool.
- **Person test:** "service businesses" and "small shop owners" were rewritten as the stylist or barber.
- **Team member in profile: no.** The remedy is Aulet's, which is to hire a target end user onto the executive team. One voice, the Owner, who is outside the profile. Decay flag: arm's-length research is owed.
- **Anti-Persona:** the operations manager of a multi-site salon group (exclusion #5: single-shop model). The pages already name this one.
- **The detail is lopsided.** The pages write the end-customer's lifecycle in far more detail than the merchant's: booking, cancelling, the manage link and Sooner Alert. That is the paying side's psychographics left thin, the trial finding `de-persona` was built for.
- **The non-buying side:** whether it owes a profile of its own is unaddressed (defect D8).

---

## 4. de-use-case — Steps 6, 7, 8

```
Use case: 5 of 10 factors mapped — front end 2/4, middle 2/2, back end 1/4 · spec built before it was drawn (25+ features live) · brochure 5 of 6 elements · QVP [MISSING] — run de-persona · Hands on: the life cycle use case, QVP [MISSING] → de-core · next de-core
```

**Run notes**
- **Real problem, as the merchant's objective (page):** "protect income from unreliable customers without manual follow-up or awkward conversations about deposits".
- **Current workflow:** [UNKNOWN]. The do-nothing option is to absorb the no-show. No page records what the merchant already pays for, so the adoption barrier cannot be named.
- **Ten factors:**

  | Factor | State | Evidence |
  |---|---|---|
  | Analyse it | mapped | landing sections, FAQ, pricing |
  | Acquire it | mapped | register, 14-day trial, no card |
  | Install it | mapped | three onboarding steps, then Connect (about 10 minutes) and Calendar |
  | Use it | mapped | booking lifecycle and dashboard |
  | Pay for it | mapped, blocked | Stripe Billing |
  | Determine a need | [UNKNOWN] | no page records it |
  | Find out about the product | [UNKNOWN] | no acquisition channel on any page |
  | Determine value gained | [UNKNOWN] | the dashboard shows current-state counts only (exclusion #4), and nothing tells the merchant what ShowUp saved them |
  | Receive support | [UNKNOWN] | no support channel on any page |
  | Buy more or spread awareness | [UNKNOWN] | testimonials are planned for "3-5 customers" |

- **Visual sequence:** register → set up shop → share link → client books and pays deposit → reminders → outcome resolves → subscribe at day 14. A drawing shown to a customer is still owed.
- **Specification:** built, not drawn: 25+ features live before any drawing went in front of a merchant. That is the IKEA-effect case Step 7 warns about. The template has no "already built" value (defect D2).
  - Visual: present.
  - Focus on Benefits: [MISSING], because there are no ranked criteria.
  - High Level: absent, because this is a full build.
  - Hits the Spot: not assessed, because the beachhead is unverified.
  - Flexible: present.
- **Brochure (the landing page):**
  - Present: name and tagline, image, number-one benefit ("Stop losing money to no-shows"), call to action.
  - Over the limit: the "three protections" block gives three supporting benefits, one more than Aulet's two.
  - Missing: **magnitude.** The launch truth audit (2026-07-20) rightly removed the unverified "94%", "3x" and "£240", and nothing measured has replaced them.
- **Features to benefits:** 25 traced, 1 with no benefit to this merchant (AI chat, which `docs/security/` audit finding B4 already says to delete).
- **QVP:** [MISSING]. No Persona means no single top priority.

---

## 5. de-core — Steps 10, 11

```
Core: none locked · class proprietary data (candidate) · owner product · barrier absent — not locked · moats 5 ranked · candidates refused 1 · position [MISSING] axes · status quo plotted no · next de-buyer
```

**Run notes:** inventory, hardest to acquire first.

| # | Asset or advantage | Owner | Class |
|---|---|---|---|
| 1 | Cross-shop attendance data and the platform-wide reliability score | product | Core candidate, proprietary data |
| 2 | The spec-anchored Feature Loop (481+ PASS, 18 patterns) | the firm (Kicksnare) | moat. Fails twice: firm-owned, and fast innovation |
| 3 | Scoring and tier-deposit engine with policy snapshots | product | neither, because it is copyable software |
| 4 | Slot recovery and Sooner Alert | product | neither |
| 5 | Stripe Connect direct charges, refunds and dispute handling | product | neither |
| 6 | Name and domain (showup.dev) | product | neither |

- **Barrier gate:** `7powers-benefit-barrier`, applied to candidate 1:

  `Leg 1: cross-shop attendance data · Benefit absent (0 paying merchants, platform identity unseeded — ADR-0001 parked) · Barrier absent (a network value deficit needs local density; none today) → pseudo-moat, fails on Benefit`

  The candidate was refused at the gate. It is a plan, not an asset, and it waits on three things: paying merchants feeding outcomes, the identity seed, and local density.
- **Defined from:** introspection and team assets. Customer data, competitor assets and founder goals were not available.
- **Disclosure:** the Core claim is already written on a vault synthesis page (2026-07-20), so the secrecy rule is moot inside a private vault. The Owner decides anything wider.
- **The chart cannot run without axes.** `docs/shaping/services-page/scout/04-competitor-intel.md` compares Square, Calendly and Cal.com on the services-editor user experience. That is design research, not a position. If it is used as one, it becomes the feature war Aulet refuses.

---

## 6. de-buyer — Steps 12, 13, 13A

```
Buyer: solo — three roles in one person, the independent stylist or barber · process 5 of 8 phases mapped · sales cycle 14-day trial plus [UNKNOWN] front end · authority ceiling [UNKNOWN] · budget operating · blocks 1 open (no working subscription checkout), 2 [UNKNOWN] · window chosen: the day after a no-show (desk-drafted) · trigger paired: a no-show cost check offered at that moment (desk-drafted) · real customers 0 · next de-money
Hands on: the purchasing-authority ceiling [UNKNOWN], the sales cycle 14 days plus [UNKNOWN] and the first-draft funnel → de-money
```

**Run notes**
- **Solo short-circuit taken.** For a chair renter or a one-person shop, the champion, the end user and the payer are one person. The mode is desk-drafted.
- **Phases mapped:**
  - prepurchase: the 14-day trial, no card
  - purchase: subscribe at day 14
  - installation: Connect (about 10 minutes plus Stripe's verification wait) and Calendar
  - getting paid: monthly or annual, plus 50p per deposit
  - buy more: the annual plan only
- **Phases unmapped:** window and trigger, lead generation, and access to influencers.
- **Block check:**

  | Block | Status |
  |---|---|
  | (a) Subscription rail: Polar acceptable-use denial (2026-12-02). Moving to Stripe Billing clears it. | open. It blocks every sale until a real paid checkout completes. |
  | (b) UK GDPR: the reliability score profiles individuals and changes the deposit they are charged. The platform identity rests on legitimate interest (gatekeeper: ICO). | [UNKNOWN], consent row required |
  | (c) Consumer-law fairness of retained deposits (gatekeeper: CMA and Trading Standards) | [UNKNOWN] |

  **Page finding:** `project-overview` §1 cites US rules (TCPA/CTIA) for a UK-only product, and the UK rules are not on the page.
- **Funnel:** the page's own "Land → Understand → Trust → Convert" covers stages 1 to 4. Loyalty and advocacy have nothing behind them, so the revenue loop has no return path yet.
- **Lighthouse and linchpin customers:** [UNKNOWN].

---

## 7. de-money — Steps 15, 16 (re-run 2026-12-06, corrected)

```
Model: subscription plus a flat transaction fee (hybrid, the incumbent) — £49 a month or £39 a month annual from the merchant through Stripe Billing, plus 50p on each deposit taken through Connect · 6 candidates graded on the four factors, scale ours not Aulet's · free-as-model none (freemium-to-premium graded, permitted by Aulet's carve-out) · capture [MISSING] · price [MISSING] — run de-use-case · ceiling [MISSING] — run de-buyer · priced for [UNKNOWN] · concepts 3 of 6 applied, 2 [MISSING] · early-tester rules 1 of 5 applied, 1 violated by the letter · stopping rule analysis still open · no elasticity printed · Hands on: the chosen model category, the price [MISSING] and the capture fraction [MISSING] → de-engine · next de-engine
```

**What the correction changed.** The first pass rejected the incumbent fee structure. It relied on the roadmap's analysis that a flat 50p fee loses money on deposits above about £20. That analysis predates #151. Since direct charges shipped (decision D5 of #151), the merchant pays Stripe's processing fee on their own connected account. ShowUp's 50p therefore no longer shrinks as the deposit grows, and the value-capture conflict is gone. The open question is now on the customer factor: #158, whether merchants will accept paying Stripe's fee plus 50p on every deposit.

**Run notes**
- **Mechanism:** the merchant pays a flat monthly or annual subscription through Stripe Billing, and ShowUp takes 50p from each deposit charged on the merchant's own Stripe account.
  - The single plan was a deliberate choice (`project-overview` §5).
  - Neither the £49 level nor the 50p fee has any basis in value on record.
  - The subscription moved from Polar to Stripe Billing on 5 Dec (#167). Polar denied ShowUp on 2 Dec.
  - `project-overview` §1 still says "$49/month", although the product charges only in pounds.

- **The four factors:**

  | Factor | Reading | Source |
  |---|---|---|
  | Customer | The merchant pays alone, monthly, from the operating budget. Willingness is [UNKNOWN], because #158 is open. On a £5 deposit the merchant nets £4.14, so 86p goes to the 50p fee and Stripe's fee. | de-buyer 2026-12-06, `current-issues.md` #158 |
  | Value creation and capture | Value lands booking by booking, when a no-show is paid for or a slot is refilled. The 50p lands on every deposit, so what ShowUp captures follows the merchant's use. The amount is [MISSING], because there is no QVP. | de-use-case 2026-12-06 |
  | Competition | [UNKNOWN]: no page records a rival's model or price. | page |
  | Distribution | Direct self-serve, with no channel to pay. | page |

- **The candidate grid.** The scale is ours: fits, neutral, conflicts, not assessed.

  | # | Candidate | Customer | Value capture | Competition | Distribution |
  |---|---|---|---|---|---|
  | 1 | Subscription only | not assessed | neutral: flat whatever the bookings | not assessed | fits |
  | 2 | Subscription plus a flat 50p fee (the incumbent) | not assessed (#158) | fits: the fee lands on each deposit, and since #151 it no longer shrinks with deposit size | not assessed | fits |
  | 3 | Percentage fee only | not assessed | fits | not assessed | fits |
  | 4 | Shared savings: a cut of deposits kept or slots refilled | not assessed | neutral: needs attribution that nothing records | not assessed | fits |
  | 5 | Freemium-to-premium: a free booking link, paid deposits | not assessed | neutral | not assessed | fits |
  | 6 | Penalty-share: a cut of retained deposits only | not assessed | conflicts: ShowUp earns only when the client fails, which sets its interest against the product's purpose | not assessed | fits |

  Candidate 5 passes the free test through Aulet's own carve-out.

- **Chosen: the incumbent (2).** Value capture and distribution decided it.
  - No conflict is accepted, but the customer factor stays open on #158.
  - It cannot be tested before settling, because there are no customers.
  - The roadmap's trigger for moving to a percentage fee is an average deposit above £15, or high-deposit trades above 20% of merchants. That move is an old-to-new price change, which belongs to `interviewmath-pricing`.
- **Effect on the engine, in words:**
  - The subscription is predictable revenue that raises lifetime value only through retention.
  - The deposit fee grows with each merchant's bookings.
  - The fee is also a cost the merchant sees on every deposit, which could slow adoption (#158).
- **Capture and price:** [MISSING], because there is no QVP. Concept 2 is [MISSING], because there is no authority ceiling.
- **Concept 3, the alternatives:**
  - The status quo: absorb the no-shows, at no charge.
  - Deposits taken by hand: a bank transfer or a payment link, with no ShowUp fee.
  - Other booking tools: [UNKNOWN], because no page prices them.
- **Concept 6:** whether £49 is high or low against the value is [UNKNOWN] until a QVP exists.
- **Moore's waves:** [UNKNOWN].
- **Early-tester rules:**
  - Trial: applied (the 14-day trial).
  - Never discount ongoing revenue: the annual plan's 20% discount breaks it by the letter (defect D9).
  - Never give the product away: not applicable, because the 100% discount code went only to the Owner's own shop.
  - Keep early terms confidential: not applicable.
  - Prefer discounting hardware: not applicable.
  - The money-back guarantee on annual lowers the customer's risk, which would support a higher capture once a QVP exists.
- **Stopping rule:** the analysis is still open. It waits on the QVP and the authority ceiling.

---

## 8. de-engine — Steps 18, 19

```
CoCA: [MISSING] — no expense or customer counts · ratio [MISSING] · verdict not run — no LTV, no CoCA · falls across periods [UNKNOWN] · motions self-serve trial only (product-led) → [UNKNOWN] · field sales [MISSING] — no LTV to gate on · horizon now short · short-term exit condition not met · ninety-day forecast [MISSING] — no customer can be named · top lever use direct sales judiciously: founder-led selling, absent from the short horizon · mode desk-drafted · regime new-venture rate, not ADR-0007 · next de-mvbp
```

**Run notes**
- **Regime banner** (the script's own wording): "Regime: new-venture cost of capital 35-75% a year (working 50%), Aulet Step 17. NOT a listed-equity discount rate and not this vault's WACC or stage hurdles (ADR-0007)." The `unit-economics.py --selftest` run passed all 8 groups, and I ran no costing mode, because no inputs exist.
- **Short-horizon motion:** Aulet says the short horizon is high-touch, founder-led selling. ShowUp's only motion is a self-serve trial page with no channel feeding it. `project-overview` §4 excludes content marketing. So the front of the go-to-market answer is [UNKNOWN] for two questions: how the merchant learns that ShowUp exists, and who tells them.
- **Expense lines:** none are recorded on any page, so tagging and the top-down formula could not run.
- **Four overlooked factors:**
  - Customers who did not buy: 7 shops, 0 paid.
  - The usual unusual event: Polar's denial.
- **Focus effect:** the market is not yet one market, so the work goes back to `de-beachhead`.

---

## 9. de-mvbp — Steps 22, 23

```
MVBP: shipped, no adoption data · 23 features shipped (plus UC-6 to UC-9 since), 0 of 3 conditions met — no MVBP, condition 2 fails outright · against the generic MVP neither — a full build · minimal 9 kept / 1 cut, 6 held back for de-expand · calibration rock solid on the money path, embarrassing acceptable elsewhere · concierged 0 elements · success defined before release yes, project-overview §6, undated · adoption 0 of 7 measures with a figure and a sample · payment measured 0 paid of 0 asked (kicksnare is the Owner's shop, through a 100% code) · CoCA [MISSING] · Hands on: the cut list with a reason against every cut, no payment evidence and no dashboard → de-expand · part two cannot run — no adoption data
```

**Run notes**
- **Shipped features are evidence of feasibility only.** TC6 proved a real deposit and refund on `kicksnare`.
- **The three conditions:**
  - Value in use: [UNKNOWN], because no merchant outside the Owner has used it.
  - Payment: **not met**, because there is no working checkout.
  - Feedback loop to the Core: not met, because the candidate needs outcomes from real bookings.
- **Retrospective cut list:**
  - Kept: booking page, deposit at booking, cutoff and refunds, confirmation and reminder SMS, scoring and tiers, slot recovery, manage link, subscription billing, minimal dashboard.
  - Held back: Sooner Alert, virtual services, Calendar conflict sync (the roadmap's own analysis says it prevents a later failure rather than activating the merchant), template customisation, dispute evidence beyond notification, no-show prediction as a separate surface.
  - Cut for good: AI chat.
- **Concierge finding:** the 8-email onboarding drip and the 14-spec Polar billing lifecycle were built for merchants who do not exist yet. A founder-led setup call and a hand-sent invoice would have served the first five.
- **Success criteria:** `project-overview` §6 (≥5 trials a month, ≥60% trial-to-paid, ≥50% slot fill, first booking within 20 minutes) counts as defined before release, though undated (defect D12).

---

## 10. de-expand — Steps 14, 24

```
Expand: REFUSED — no verified beachhead (0 of 3 conditions hold, 0 of 10 customers) · gate 1 nothing to dominate · dominance not run · premature artefacts 4 (3 built, 1 specified), 3 correctly parked · direction none · asset reused none · team agreement [MISSING] · candidates not assembled · beachhead market [MISSING] · overall market [MISSING] · one-billion rule cannot read · follow-on test cannot test — Core [MISSING] · held-back features withheld · cannot run past gate 1
Hands on: [MISSING] a verified beachhead — de-beachhead
```

**Premature artefacts, built or specified before Steps 1 and 2.** Each moves to the Step 14 list and out of the current build. None is deleted.

| Artefact | Where recorded | Step that owns it | State |
|---|---|---|---|
| Seven trades served at once, with per-trade MCC mapping | `mcc-mapping.ts`, `project-overview` §2 | Step 14 | built |
| Virtual services (Google Meet) | roadmap, shipped 2026-08-02 | Step 24 | built |
| Sooner Alert, a feature for the non-paying side | roadmap, 2026-08-08 | Step 24 | built |
| Platform identity, "silently created on first booking (day one)" | `CONTEXT.md` glossary | Step 14 | specified as day-one behaviour, though the roadmap keeps it parked |

**Correctly parked:** multi-currency, the agent-facing booking endpoint, and the Jev decision layer. The roadmap's merchant-count triggers ("build when merchant count exceeds ~50") are the right shape, and they are what this scan is meant to enforce.

---

## 11. de-canvas — the 26 units, the Canvas and the sweep (hub, closing pass)

```
Canvas: gate IDE · sides 2 · steps evidenced 1 of 26 · boxes filled 0 of 8 nameable · raison d'être [MISSING] · commitment 0 of 8 · swept 17, wording-gate fails 12 → pm-assumptions · overall economics [MISSING] · weakest step 1 market segmentation → de-beachhead · ran the nine leaves on the Owner's sweep request
Hands on: de-beachhead — primary market research on the five shortlisted trades, the conversations designed by pm-interview-prep; harder side first: merchant
```

**Units:**
- Evidenced (1): Step 15.
- Partial (15): Steps 0, 1, 3, 6, 7, 10, 11, 13, 14, 16, 18, 20, 21, 22 and 24.
- Empty (10): Steps 2, 4, 5, 8, 9, 12, 13A, 17, 19 and 23.

**Canvas boxes:**
- Raison d'être: empty.
- The six themes: all partial.
- Overall economics: [MISSING]. I read the `de-engine` verdict and it has no figure.
- Boxes 9 and 10: [UNKNOWN], because the Workbook is not ingested.

This is not the Business Model Canvas.

**Spiraling innovation:**
- Step 6: perfected in isolation. UC-1 to UC-10 are written to spec-anchored rigour and have never been shown to a merchant.
- Step 7: perfected (built).
- Step 8: absent.
- Step 9: absent.

The loop was skipped, and the IKEA effect applies.

**Work done out of order:** Steps 7, 15, 16, 18, 22 and 24 were done before Steps 2, 4, 5, 8 and 9. The steps are sequential but not linear, so this sends the work back and condemns nothing already built.

### The plan-wide sweep

Each row is in the page's own words, followed by the five-condition gate (Specific, Singular, Important, Measurable, Testable) and the rewrite. M = merchant side, E = end-customer side.

| # | As the page states it | Step | Side | S | Si | I | M | T | Rewrite |
|---|---|---|---|---|---|---|---|---|---|
| 1 | ShowUp protects service businesses from revenue loss caused by no-shows and late cancellations | 8 | M | fail | fail — "and" | pass | fail | fail | 1a An independent UK stylist or barber loses more than £49 a month to no-shows · 1b … to late cancellations |
| 2 | Merchants will ask their clients for a deposit | 3 | M | fail | pass | pass | fail | pass | A UK stylist or barber on trial connects Stripe and turns a deposit on before their first booking (read off the step-4 skip rate the roadmap names) |
| 3 | Customers will pay a deposit to book | 6 | E | fail | pass | pass | fail | pass | Of clients who open a deposit-required booking page, the share who complete payment stays above an agreed floor |
| 4 | Clients will book through the merchant's link instead of messaging (pm-assumptions leap of faith) | 6 | E | fail | pass | pass | pass | pass | … clients of UK stylists and barbers … |
| 5 | A 180-day single-shop score separates no-showers from attenders | 10 | M | pass | pass | pass | pass | pass | kept. Difficulty stated: needs months of outcomes per shop |
| 6 | Slot recovery fills at least half of cancelled paid slots | 8 | M | pass | pass | pass | pass | pass | kept |
| 7 | Merchants will pay £49 a month | 16 | M | fail | pass | pass | pass | pass | A UK stylist or barber who reached a first deposit-backed booking pays £49 a month |
| 8 | At least 60% of trials convert to paid | 18 | M | pass | pass | pass | pass | pass | kept. Difficulty stated: there is no live checkout |
| 9 | At least five new trial sign-ups a month | 18 | M | pass | pass | pass | pass | pass | kept |
| 10 | Merchants want to protect income without manual follow-up or awkward deposit conversations | 3 | M | pass | fail — "or" | pass | fail | pass | 10a … without manual follow-up · 10b … without the deposit conversation, each read as the stated top fear |
| 11 | Target merchants keep their appointments in Google Calendar | 6 | M | pass | pass | pass | pass | pass | kept (workflow fit) |
| 12 | A merchant can run ShowUp beside, or instead of, the booking tool they use today | 6 | M | fail | fail — "or" | pass | fail | pass | 12a … beside the current tool · 12b … instead of it. The proxy product is [UNKNOWN] |
| 13 | The value still appeals at trial end | 8 | M | pass | pass | pass | fail | pass | A merchant with a first deposit-backed booking in the trial subscribes at day 14 (appeal at the moment of purchase) |
| 14 | Running a merchant costs well under the subscription | 16 | M | pass | pass | pass | fail | pass | Monthly per-merchant cost (Twilio SMS, Resend, Vercel, Neon, Upstash, Stripe Billing fees) leaves a positive gross margin at £49 |
| 15 | Merchants will accept paying Stripe's fee plus 50p on every deposit, refunds included (#158) | 16 | M | fail | pass | pass | fail | pass | A UK stylist or barber on trial keeps deposits switched on after seeing the net per deposit (£4.14 on £5) |
| 16 | End-customers will accept a platform identity and merchants will value a pre-scored client | 14 | both | pass | fail — "and" | fail | fail | pass | 16a (E) … accept the identity for lower deposits · 16b (M) … value a pre-scored client. Difficulty stated: needs Phase 2 |
| 17 | Merchants' clients will book through AI agents before merchants ask | 14 | M | fail | pass | fail | fail | pass | kept with Important failing. It does not bear on the beachhead now |

**Interrogation targets:**
- Persona priorities: [MISSING], because there is no Persona.
- Appeal at purchase: swept (13).
- Workflow fit: swept (11, 12).
- Gross margin: swept (14), against the development cost items; the fee question in 15 is #158.

**Customer flags for de-buyer:** lighthouse none found · linchpin none found.

**Wording gate:** 17 items swept · 12 fail at least one condition · 4 split by the "and" test · 3 kept with the difficulty stated.

**Hand-over:** 21 items, unranked: 18 on the merchant side and 3 on the end-customer side. They go to pm-assumptions, then pm-test-design.

**Team discussion owed:** this sweep was drafted in one pass by one reader. The discussion Aulet values most has not been held, and the Owner owes it, with at least one merchant in the room once any exist.

**Out of scope for this family:** the founding team in depth, financial literacy, culture, product development, selling and sales execution, customer success, scaling, raising money, leadership, governance.

**Flags:** IDE gate with ownership on the SME side · multi-sided, recorded only as lifecycles · no raison d'être · solo founder · no first draft at Step 6 or Step 8 · overall economics unread · sweep drafted in one pass · zero paying customers · work done out of order.

**Unknown and missing (whole sweep):** UNKNOWN 36 · MISSING 32, a literal count of the tokens printed in sections 1 to 11, repeats included.

**Honesty:**
- Two of the ten Canvas boxes cannot be named.
- The overall-economics box reads `de-engine` and computes nothing. Aulet's 50% is a venture rate and never inherits this vault's WACC (ADR-0007).
- The score counts evidence and grades no quality.
- Every leaf here is desk work from pages. Not one cell rests on a conversation with a merchant.
- The pre-gate judges scope, not the business.
- Plus the shared caveats in `wiki/concepts/24-steps-framework.md`.

---

## Defects found in the skills

Classes as in the pm-* rerun: **A** no input on this product · **B** contradicts another step or the template · **C** template field no step produces · **F** hand-off that does not line up · **H** ambiguity that forced a guess.

1. **D1 — de-canvas step 2, C.** The step offers two kinds of multi-sidedness: separate markets, or parties inside one buying organisation. A B2B2C product fits neither. The merchant's clients are outside the buying organisation and are not a market of their own. The template has no value for it, so the run had to invent "one market plus a non-buying participant side".
2. **D2 — de-use-case step 6 and template, C.** Step 7 assumes the product is not built ("Built: no — Step 7 stops at the drawing"). A shipped product has no value to print. `de-mvbp` has a shipped-product branch, and `de-use-case` has none.
3. **D3 — de-canvas step 3, H.** The commitment checklist counts items "acknowledged or not". A page that is silent on all eight prints "0 of 8", which reads as the verdict on the founder that the honesty line forbids. There is no "not recorded" value.
4. **D4 — de-canvas step 1, H.** The pre-gate does not say whether it judges the venture or its customers. The shared caveat ("a service firm fails his own opening gate") could be read against a SaaS whose customers are service firms. I judged ShowUp itself.
5. **D5 — de-canvas step 10, H.** The weakest step is "the earliest empty or partial unit whose owner is a skill". Step 0 qualifies, and it is owned by the hub itself, so the route would point back to `de-canvas`. I took Step 1 and flagged the Step 0 gap for the Owner.
6. **D6 — de-beachhead step 4, H.** "Choose exactly one segment" gives no rule when every distinguishing cell is [UNKNOWN]. The only alternative, "the step has not run", applies to a user who refuses to choose, not to missing evidence. I took a provisional pick from page signals and labelled it.
7. **D7 — de-expand step 2 against de-beachhead, B.** Gate 1 refuses "a venture with no chosen beachhead". `de-beachhead` can return a chosen segment with 0 of 3 conditions holding and the ten-customer gate firing. Whether that segment "stands" is undefined, and I refused.
8. **D8 — de-persona step 0, A.** The rule is one profile per side. With a non-buying participant side (D1), no step says whether that side owes a profile, a use case or an MVBP. `de-use-case` and `de-mvbp` both count "use cases owed" from the fan-out, and the fan-out cannot say.
9. **D9 — de-money step 10, H.** Does "never discount ongoing revenue" forbid the standard 20% discount for annual prepayment? The rule is aimed at early testers, but its wording catches every annual plan.
10. **D10 — withdrawn.** The first pass reported that `de-money` gives no rule on whether restructuring an incumbent's fee is a model choice or a price change. The case that raised it rested on a stale roadmap entry about margins, corrected in section 7. The question may still be real, but this run no longer shows it.
11. **D11 — de-engine step 2, H.** The horizons default to year 1, years 2 to 3 and years 4 to 5, but nothing says when year 1 starts. That matters for a product five months into production with zero customers.
12. **D12 — de-mvbp step 7, H.** "Pre-registered with its date": `project-overview` §6 sets the criteria before any release, but it is undated. The template has no value for a definition that came first but has no date.
13. **D13 — argument hints in five skills, H.** These hints carry ShowUp readings that no ShowUp file contains:
    - `de-money`: "QVP 400 GBP per month … solo barber approves to 100 GBP"
    - `de-core`: "priority 1 fewer no-shows, priority 2 setup time"
    - `de-mvbp`: "23 features live, no paying customer"
    - `de-use-case`: "merchant Persona, top priority money lost to no-shows"
    - `de-persona`: "merchant side"

    A grep of `docs/context/`, `CONTEXT.md` and the pipeline page finds none of the figures. This is the same leak class as pm defects 6, 15 and 17, though milder, because it sits in hints and not in procedure. A literal run is still nudged toward those figures.
14. **D14 — the whole family, F.** This is pm defect 30 again. The 2026-12-02 pm-* verdicts were never cached, so `de-canvas` could not fold `pm-assumptions` for Step 20 and rated it from the file. The slug `showup` still becomes the ticker `SHOWUP` (pm defect 31).
15. **D15 — de-canvas Composition against the sweep table, H.** `de` is neither in `prompts/03-synthesis.md`'s sweep table nor in its "not a company sweep" list. "Sweep the de family" therefore has no defined route. Meanwhile `de-canvas` says it is the family's only caller, with a budget of one leaf. The run treated the Owner's request as consent to run each leaf as a single skill.

**Counts by class:** A 1 · B 1 · C 2 · F 1 · H 9 — 14 defects (D10 withdrawn).
