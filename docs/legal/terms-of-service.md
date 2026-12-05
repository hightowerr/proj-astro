# ShowUp Terms of Service

> **DRAFT for review — not yet published.** Items in `[square brackets]` are placeholders the owner must
> fill. Notes marked **REVIEW** are questions for a qualified reviewer. Remove both before publishing at
> `/terms`.

**Last updated:** [EFFECTIVE DATE]

These terms are an agreement between you, the business that uses ShowUp, and us. Please read them before
you start a trial or subscribe. Part A covers your use of ShowUp. Part B is a short summary for your
customers, who book through ShowUp but do not have an account. Schedule 1 covers how we handle your
customers' personal data on your behalf.

---

## Who we are

ShowUp is provided by **[OWNER FULL LEGAL NAME]**, a sole trader trading as **ShowUp**, of
**[TRADING ADDRESS, UK]** ("**ShowUp**", "**we**", "**us**").

- Email: **support@showup.dev**
- Website: **https://showup.dev**

We are not registered for VAT.

> **REVIEW:** UK business-names rules require a sole trader's name and an address for service to appear on
> the website and on business documents when trading under another name. Confirm the address can be
> published, or use a service address.

---

# Part A — Terms for businesses

## 1. Definitions

- **Account**: the login you create to use ShowUp.
- **Merchant**, **you**: the business, or the person acting for it, that holds an Account.
- **Customer**: a person who books an appointment with you through ShowUp.
- **Service**: the ShowUp software: booking pages, reminders and confirmations by SMS and email,
  deposits and cancellation policies, reliability scoring, slot recovery, the dashboard, and the related
  features we make available.
- **ShowUp Pro**: the paid subscription to the Service.
- **Trial**: the free period described in clause 4.
- **Deposit**: an amount a Customer pays you through the Service to secure an appointment.
- **Stripe**: Stripe Payments UK Ltd and its affiliates, who process all payments made through ShowUp.

## 2. Who can use ShowUp

2.1 ShowUp is for businesses only. By creating an Account you confirm that you are acting for the purposes
of your trade, business or profession, and that you are at least 18.

2.2 If you create an Account for a business, you confirm you are authorised to accept these terms for it.

2.3 Because you use ShowUp as a business, consumer protection rights that apply to consumers buying for
personal use do not apply to your subscription. Nothing in these terms affects the rights your own
Customers have under consumer law.

## 3. Your Account

3.1 You must give us accurate information and keep it up to date.

3.2 You are responsible for everything done through your Account, and for keeping your password secure.
Tell us at support@showup.dev straight away if you think someone else has used it.

3.3 One Account serves one business. Do not share an Account between separate businesses.

## 4. Free trial

4.1 A new Account starts with a **14-day free trial**. You do not need a payment card to start it.

4.2 During the trial you can use the full Service.

4.3 When the trial ends without a subscription, your booking page pauses and you cannot take new
bookings. Appointments already booked still go ahead, including their reminders, deposits and refunds.
Your settings, services, policies and Customer records are kept, and subscribing makes your booking page
live again.

4.4 If you subscribe before the trial ends, your subscription starts and you are charged straight away.
Any trial days left end at that point.

## 5. Subscription, price and payment

5.1 ShowUp Pro costs:

| Plan | Price |
|---|---|
| Monthly | **£49 per month** |
| Annual | **£468 per year** (the same as £39 per month) |

We are not registered for VAT, so no VAT is added. If we become VAT-registered, VAT will be added to these
prices at the applicable rate, and we will tell you at least 30 days before it applies.

5.2 You pay in advance for each billing period by card, through Stripe's secure checkout. We do not see or
store your full card details.

5.3 Your subscription renews automatically at the end of each billing period, at the then-current price,
until you cancel.

5.4 We may change the price. We will email you at least **30 days** before a new price applies to your next
renewal. If you do not agree, you can cancel before that renewal.

5.5 You can switch between Monthly and Annual from **Settings → Billing → Manage subscription**.
- Switching **to Annual** takes effect straight away. You are charged the annual price, less a credit for
  the unused part of your current month.
- Switching **to Monthly** takes effect at your next renewal date.

5.6 Receipts and invoices are emailed by Stripe and are available under **Manage subscription**.

## 6. Failed payments

6.1 If a renewal payment fails, we will email you and show a notice in your dashboard. Your booking page
**stays live** while we retry.

6.2 We retry the payment over the following **two weeks**. You can update your card at any time from the
notice or from **Manage subscription**.

6.3 If the payment still has not succeeded after two weeks, your subscription ends and your booking page
pauses, as described in clause 4.3. You can subscribe again at any time.

## 7. Cancelling, refunds and the annual money-back guarantee

7.1 You can cancel at any time from **Settings → Billing → Manage subscription**. Cancellation takes effect
at the **end of your current billing period**. You keep full use of ShowUp until then. After it, your
booking page pauses as described in clause 4.3.

7.2 **Monthly plan:** we do not refund any part of a monthly payment, including for a part-month.

7.3 **Annual plan — 14-day money-back guarantee:** if you ask within **14 days** of paying for an annual
subscription, we will refund the full annual payment and end your subscription immediately. Email
support@showup.dev from the address on your Account. After 14 days, annual payments are not refundable,
except under clause 7.4.

7.4 We will refund you in proportion if we end your subscription without cause under clause 14.3, or if
the Service is unavailable for a long period because of something within our control.

> **REVIEW:** confirm the refund wording, and whether clause 7.4 should name a minimum outage length.

## 8. Deposits and payments from your Customers

8.1 Deposits are processed by **Stripe** through Stripe Connect. To take Deposits you must open a Stripe
account through ShowUp and accept Stripe's terms, including the
[Stripe Connected Account Agreement](https://stripe.com/legal/connect-account). Your agreement with
Stripe is between you and Stripe.

8.2 Each Deposit is charged on **your** Stripe account. You are the seller to your Customer. Your business
name appears on their card statement, and Stripe pays out to your bank account.

8.3 For each Deposit over 50p, ShowUp charges a **platform fee of 50p**, collected by Stripe from that
Deposit. Stripe's own processing fees are charged to your Stripe account. If a Deposit is refunded, the
platform fee is refunded with it.

> **REVIEW:** the code refunds the application fee on a refund (`refund_application_fee: true`). Confirm
> this is the intended commercial position before publishing.

8.4 **You** set your deposit amounts, cancellation window and policy in the Service. You are responsible
for:
- making sure your policy is fair, lawful and clearly shown to Customers before they book (the Service
  shows it on your booking page);
- dealing with your Customers' refund requests and complaints; and
- responding to disputes and chargebacks, which Stripe handles on your account.

8.5 We are not a party to the contract between you and your Customer, and we are not responsible for the
services you provide.

## 9. Messages to your Customers

9.1 The Service sends booking confirmations, reminders, confirmation requests, cancellation links and slot
offers to your Customers by SMS and email, on your behalf.

9.2 You are responsible for having a lawful basis to contact your Customers, and for the content of any
message template you edit.

9.3 Customers can stop SMS messages by replying **STOP**. The Service honours this.

9.4 We use reputable providers, but we cannot guarantee that every SMS or email is delivered, or delivered
on time.

## 10. Reliability scores and deposit tiers

10.1 The Service scores each Customer's attendance history **with your business only**. It uses that score
to place them in a tier, which can decide whether they pay a Deposit and how much, according to the
settings you choose.

10.2 You decide whether and how to use scores and tiers. You must not use them in a way that discriminates
unlawfully. You should be able to explain a decision to a Customer who asks, and review it by hand when
asked.

> **REVIEW:** a tier that decides whether a Customer must pay is automated decision-making. Check UK GDPR
> Article 22 (as amended by the Data (Use and Access) Act 2025): whether this decision has a "similarly
> significant effect", and what safeguards (information, human review) the merchant and ShowUp must offer.

## 11. Google Calendar (optional)

If you connect Google Calendar, the Service reads your calendar to avoid double bookings, and creates
events for appointments, including the Customer's name and the service. You can disconnect it at any time
in Settings. Google's terms apply to your Google account.

## 12. Acceptable use

You must not:
- use the Service for anything unlawful, fraudulent or harmful;
- send spam, or contact people without a lawful basis;
- upload content that infringes someone else's rights, or is offensive or misleading;
- try to break, overload, scrape, copy or reverse-engineer the Service, or get around its security; or
- resell the Service, or give access to anyone outside your business.

## 13. Availability and support

13.1 We aim to keep the Service available at all times, but we do not guarantee it will be uninterrupted
or error-free. We may pause it for maintenance, and we will try to give notice of planned work.

13.2 Support is by email at **support@showup.dev**. We aim to reply within [TWO] working days.

13.3 We may change or improve features. If we remove a feature you rely on, we will try to give you
reasonable notice.

## 14. Ending the agreement

14.1 You can stop using ShowUp at any time by cancelling under clause 7.

14.2 We may suspend or close your Account straight away if you seriously or repeatedly breach these terms,
fail to pay, use the Service unlawfully, or put other users, Customers or ShowUp at risk.

14.3 We may also end the agreement for any reason by giving you at least **30 days'** notice by email. In
that case we refund any prepaid amount for the period after the end date.

14.4 When your Account closes, we keep your data for **[90] days** so that you can ask for a copy. After
that we delete it, except for anything the law requires us to keep, such as financial records. See the
Privacy Policy and Schedule 1.

## 15. Intellectual property

15.1 We own the Service and everything in it, apart from your content. You get a non-exclusive,
non-transferable right to use the Service while your Account is open.

15.2 You keep ownership of your content: your business details, services, photos and Customer records. You
give us permission to use it only to run the Service for you.

15.3 If you send us feedback or ideas, we may use them freely.

## 16. Liability

16.1 Nothing in these terms limits liability for death or personal injury caused by negligence, for fraud,
or for anything else the law does not allow us to limit.

16.2 We are not liable for:
- loss of profit, revenue, business, goodwill or anticipated savings;
- indirect or consequential loss;
- what happens between you and your Customers, including no-shows, disputes and refunds; or
- the acts or failures of Stripe, Google, mobile networks or email providers.

16.3 Our total liability to you in any 12-month period is limited to the subscription fees you paid us in
that period.

16.4 You will cover our reasonable losses caused by your breach of these terms, your unlawful use of the
Service, or claims from your Customers about your services.

## 17. Changes to these terms

We may update these terms. We will email you at least **30 days** before a change that affects you takes
effect, unless the change is required by law sooner. If you do not agree, you can cancel before the change
applies. Continuing to use ShowUp after that means you accept it.

## 18. General

18.1 These terms, the Privacy Policy and Schedule 1 are the whole agreement between us about ShowUp.

18.2 If any part of these terms is found invalid, the rest still applies.

18.3 If we do not enforce a right straight away, we can still enforce it later.

18.4 You may not transfer this agreement without our written consent. We may transfer it to a business
that takes over ShowUp, and we will tell you if we do.

18.5 These terms are governed by the law of England and Wales. The courts of England and Wales have
jurisdiction.

---

# Part B — For customers who book through ShowUp

If you book an appointment through a ShowUp booking page:

- **Your booking is with the business**, not with ShowUp. ShowUp provides the booking software.
- **Deposits and cancellations** follow the business's policy, which is shown before you book. Deposits are
  charged by the business through Stripe. ShowUp never sees your full card details.
- **Managing your booking:** use the link in your confirmation message to view or cancel your appointment.
  Anyone with the link can cancel, so do not share it.
- **Messages:** you will get booking confirmations and reminders by SMS and email. Reply **STOP** to stop
  SMS messages.
- **Your information:** the business decides how your information is used. ShowUp handles it on their
  behalf. See our [Privacy Policy](/privacy).
- **Questions or complaints** about the appointment: contact the business. About the booking system:
  support@showup.dev.

Nothing here affects your rights as a consumer.

---

# Schedule 1 — Data processing terms

These terms apply when we handle personal data about your Customers on your behalf, as required by Article
28 of the UK GDPR.

**1. Roles.** For Customer personal data in the Service, **you are the controller** and **we are your
processor**.

**2. What we process.**
- **Subject matter and purpose:** providing the Service: bookings, messages, deposits, scoring, slot
  recovery and calendar sync.
- **Data subjects:** your Customers.
- **Data:** name, phone number, email address, appointment history, attendance and no-show records,
  reliability score and tier, deposit and refund records, messages sent and received, SMS opt-outs, and
  Sooner Alert preferences.
- **Duration:** while your Account is open, and then as set out in clause 14.4.

**3. Instructions.** We process Customer data only on your documented instructions, which are these terms
and the settings you choose in the Service, unless the law requires otherwise. We will tell you if we
think an instruction breaks data protection law.

**4. Confidentiality.** Anyone we authorise to process Customer data is bound by confidentiality.

**5. Security.** We use appropriate technical and organisational measures, including:
- encryption in transit (HTTPS) and at rest by our hosting providers;
- encrypted storage of calendar access tokens;
- manage links stored only as a hash;
- removal of phone numbers and email addresses from error reports; and
- access limited to what is needed to run and support the Service.

**6. Sub-processors.** You authorise us to use the sub-processors listed in the Privacy Policy. We will
give you at least **14 days'** notice of a new sub-processor by email or in the Service. If you object on
reasonable data protection grounds, you may end the agreement and receive a refund of any prepaid amount
for the remaining period. We impose data protection terms on each sub-processor and remain responsible for
them.

**7. International transfers.** Some sub-processors process data outside the UK. We transfer data only
with a lawful safeguard: a UK adequacy regulation (including the UK–US data bridge for certified US
companies), the UK International Data Transfer Agreement, or the UK Addendum to the EU Standard Contractual
Clauses.

**8. Assistance.** Taking into account the nature of the processing, we will help you to:
- respond to Customers exercising their data protection rights;
- meet your security obligations; and
- carry out any data protection impact assessment.

**9. Personal data breaches.** We will tell you **without undue delay**, and in any case within **48
hours** of becoming aware of a breach affecting Customer data. We will give you the information you need
to meet your own obligations.

**10. Deletion.** When the agreement ends, we delete or return Customer data as set out in clause 14.4,
unless the law requires us to keep it.

**11. Information and audits.** We will make available the information you reasonably need to show
compliance with Article 28, and allow for reasonable audits on at least 30 days' notice, at your cost, no
more than once a year, unless a regulator requires otherwise.

> **REVIEW:** confirm the 48-hour breach window and the 14-day sub-processor notice period are practical
> for a sole trader.
