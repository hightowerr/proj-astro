# ShowUp Privacy Policy

> **DRAFT for review — not yet published.** Items in `[square brackets]` are placeholders the owner must
> fill. Notes marked **REVIEW** are questions for a qualified reviewer. Remove both before publishing at
> `/privacy`.

**Last updated:** [EFFECTIVE DATE]

This policy explains what personal information ShowUp handles, why, who we share it with, and your
rights. It is written for three groups:

- **businesses** that use ShowUp (we call them **merchants**);
- **customers** who book appointments with those businesses; and
- **visitors** to showup.dev.

## 1. Who we are

ShowUp is provided by **[OWNER FULL LEGAL NAME]**, a sole trader trading as **ShowUp**, of
**[TRADING ADDRESS, UK]**. For data protection questions, email **support@showup.dev**.

We are registered with the Information Commissioner's Office (ICO): registration number **[ICO
REGISTRATION NUMBER]**.

> **REVIEW / OWNER TO DO:** most sole traders processing personal data must pay the ICO data protection
> fee. Check whether it applies at ico.org.uk, register, and fill in the number.

## 2. Our role: controller or processor

- **Merchants and visitors:** we decide how your information is used, so we are the **controller**.
- **Customers of a business:** the **business you book with is the controller** of your booking
  information. ShowUp handles it **on that business's behalf** as their **processor**, under a contract
  that limits what we may do with it. Questions about how a business uses your information should go to
  that business first. We will help them answer.

## 3. Information about merchants

| What | Why | Lawful basis |
|---|---|---|
| Name, email, password (stored only as a secure hash), sign-in sessions | Create and secure your account | Contract |
| Business name, address, phone, services, prices, opening hours, policies, photos | Run your booking page and the Service | Contract |
| Subscription status, plan, billing customer reference (from Stripe) | Bill for ShowUp Pro and control access | Contract |
| Stripe Connect account reference and onboarding status | Let you take deposits | Contract |
| Google Calendar access (only if you connect it), stored encrypted | Avoid double bookings and add appointments to your calendar | Contract |
| Emails we send you (welcome, setup tips during the trial, billing notices) | Help you set up and keep your account working | Contract; legitimate interests (helping you get value from your trial) |
| Support emails | Answer your questions | Legitimate interests |

> **REVIEW:** the trial onboarding emails (a seven-email sequence) are mostly service guidance. If any of
> them promote paid features, PECR treats a sole-trader merchant as an individual subscriber, so those
> emails need consent or the soft opt-in, and an unsubscribe link.

**Payment card details** are entered on Stripe's secure pages. We never see or store your full card number.
**Identity checks** for taking deposits are done by Stripe, not by us.

## 4. Information about customers of businesses on ShowUp

When you book with a business through ShowUp, we process this information **on the business's behalf**:

- name, phone number and email address;
- appointment details: service, date, time and status, and whether you attended, cancelled or did not
  show;
- deposits and refunds: amounts and status, and Stripe payment references, but **not** your card details;
- messages sent to you, and replies you send by SMS, including any **STOP** request;
- a **reliability score and tier** based on your attendance history **with that business only**;
- Sooner Alert preferences, if you ask to hear about earlier slots; and
- a secure link to manage your booking, stored only in a scrambled (hashed) form.

**How it is used:** to confirm and remind you about appointments, take deposits, let you cancel, offer
earlier slots, and help the business reduce no-shows.

**Automated decisions.** A business can set ShowUp so that your reliability tier decides whether you are
asked to pay a deposit, and how much. The tier is calculated automatically from your attendance history
with that business. It is **not shared** with other businesses on ShowUp. If you think a decision about you
is wrong, contact the business: you can ask them to explain it and to review it by hand. You can also
email us and we will help the business do so.

> **REVIEW:** confirm this meets UK GDPR Article 22 and the Data (Use and Access) Act 2025 safeguards for
> automated decision-making, including whether a deposit requirement is a "similarly significant effect".

## 5. Information about website visitors

When you visit showup.dev we, or our hosting provider, process technical information: your IP address,
browser and device type, and the pages you request. We use it to deliver the site, keep it secure, and
prevent abuse. For example, booking requests are rate-limited by IP address and phone number, and these
counters expire automatically.

**Lawful basis:** legitimate interests in running a secure, reliable service.

## 6. Cookies

We use **only cookies that are strictly necessary** to run ShowUp:
- a **sign-in session cookie** that keeps merchants logged in; and
- security cookies set by our hosting provider.

We also store a small note in your browser (session storage) when you dismiss a notice, so it stays hidden.

We do **not** use analytics, advertising or tracking cookies. Strictly necessary cookies do not need
consent, so we do not show a cookie banner. If that changes, we will ask for your consent first.

> **REVIEW / OWNER TO DO:** confirm no other cookies are set in production (check the browser's storage on
> showup.dev, including any set by Vercel or Stripe's checkout page).

## 7. Who we share information with

We do **not** sell personal information, and we do not share it for advertising.

We use these service providers (sub-processors) to run ShowUp:

| Provider | What they do | Where data may be processed |
|---|---|---|
| **Stripe** | Subscription payments, deposits, refunds, identity checks for deposit-taking | UK, EU, US |
| **Vercel** | Hosts the website and application | [REGION — e.g. EU/US] |
| **Neon** | Database | [REGION] |
| **Upstash** | Short-lived data: sign-in sessions and rate limits | [REGION] |
| **Twilio** | Sends and receives SMS | US |
| **Resend** | Sends email | US |
| **Sentry** | Error monitoring; phone numbers and emails are removed before errors are sent | [REGION — US or EU] |
| **Google** | Calendar sync, only for merchants who connect it | US |

We also share information:
- with the **business you book with**, if you are a customer;
- with professional advisers, such as an accountant or lawyer;
- where the law requires it, or to protect rights, safety or prevent fraud; and
- with a buyer, if ShowUp is sold, in which case this policy continues to apply.

## 8. International transfers

Some providers process information outside the UK, mainly in the United States. When they do, we rely on a
lawful safeguard:
- a UK adequacy regulation, including the **UK–US data bridge** for companies certified under it; or
- the UK **International Data Transfer Agreement**, or the **UK Addendum** to the EU Standard Contractual
  Clauses.

## 9. How long we keep information

| Information | How long |
|---|---|
| Merchant account and business data | While the account is open, then **[90] days** after it closes so you can request a copy, then deleted |
| Customer booking data held for a business | As the business instructs, and deleted after the business's account closes, as above |
| Billing and payment records | **6 years**, as UK tax law requires |
| Support emails | **[2] years** after the conversation ends |
| Error reports (Sentry) | **[90] days** (provider default) |
| Rate-limit counters | Minutes to hours; they expire automatically |

> **REVIEW / OWNER TO DO:** the Service has no automatic deletion job yet. Deletion after account closure is
> manual today. Either build it, or state "within [90] days of a written request" until it exists.

## 10. How we protect information

- All traffic uses HTTPS.
- Our providers encrypt stored data.
- Google Calendar access tokens are encrypted.
- Booking-management links are stored only as a hash.
- Error reports are scrubbed of phone numbers and email addresses.
- Access is limited to what is needed to run and support ShowUp.

No system is perfectly secure. If a breach puts you at risk, we will tell you and the ICO as the law
requires.

## 11. Your rights

You have the right to:
- **access** a copy of your information;
- **correct** inaccurate information;
- **erase** your information in some circumstances;
- **restrict** or **object to** processing, including processing based on legitimate interests;
- **data portability**, in some circumstances; and
- **not be subject to a solely automated decision** with legal or similarly significant effects, and to
  ask for human review, where that right applies (see section 4).

**Merchants and visitors:** email **support@showup.dev**.

**Customers of a business:** contact the business you booked with, who is the controller. You can also email
us and we will pass on your request and help them answer it.

We reply within **one month**, and we may extend this by up to two months for complex requests. We may ask
you to confirm your identity.

**Complaints.** Please contact us first. You can also complain to the **Information Commissioner's Office**:
ico.org.uk/make-a-complaint · 0303 123 1113.

## 12. Children

ShowUp accounts are for businesses and adults. We do not knowingly collect information from children for
our own purposes. A business that takes bookings for children is responsible for doing so lawfully.

## 13. Changes to this policy

We may update this policy. We will post the new version here and change the date at the top. If a change is
significant, we will email merchants before it takes effect.
