# Legal drafts — terms of service and privacy policy

Drafts for go-live readiness (#174 step 0, #39 decision 2026-12-05). **Not legal advice.** Have them
reviewed by someone qualified before publishing at `/terms` and `/privacy`.

- [terms-of-service.md](./terms-of-service.md): Part A for merchants, Part B for their customers,
  Schedule 1 data processing terms (UK GDPR Article 28)
- [privacy-policy.md](./privacy-policy.md): merchants, customers and visitors

Written from what the code does on `master` at `7f7b2df` (2026-12-05), not from the Booksy and Fresha
examples. The structure borrows from them; their marketplace, AI and gift-card terms do not apply to
ShowUp and were left out.

## Owner to fill in

| Placeholder | Where |
|---|---|
| `[OWNER FULL LEGAL NAME]`, `[TRADING ADDRESS, UK]` | Both, "Who we are" |
| `[EFFECTIVE DATE]` | Both |
| `[ICO REGISTRATION NUMBER]` | Privacy § 1: register and pay the ICO fee first |
| `[REGION]` for Vercel, Neon, Upstash, Sentry | Privacy § 7: read each dashboard's project region |
| `[TWO]` working days support reply | Terms § 13.2 |
| `[90]` days retention after closure, `[2]` years support emails, `[90]` days Sentry | Terms § 14.4, Privacy § 9 |

## Questions for the reviewer

1. **Automated decisions** (Terms § 10, Privacy § 4): does a reliability tier that decides whether a
   customer pays a deposit fall under UK GDPR Article 22, as amended by the Data (Use and Access) Act 2025?
   What safeguards are owed, and by whom?
2. **Refunds** (Terms § 7): is the wording of the 14-day annual money-back and the no-refund monthly plan
   enforceable as written for business customers?
3. **Platform fee refund** (Terms § 8.3): the code refunds the 50p fee with a refunded deposit. Confirm this
   is the intended position.
4. **Liability cap** (Terms § 16.3): is 12 months of fees reasonable under the Unfair Contract Terms Act
   1977 for small businesses?
5. **Data processing schedule**: are the 48-hour breach notice and 14-day sub-processor notice right?
6. **Onboarding emails and PECR** (Privacy § 3).
7. **Business-names disclosure**: name and address for service on the site.

## Gaps in the product that the drafts expose

- **No automatic deletion** after an account closes (Privacy § 9). Manual for now.
- **No in-app data export** for merchants. Requests are handled by email.
- **Cookies**: the drafts claim strictly necessary only. Confirm on production before publishing.
- **Customer-facing link**: the booking page and messages should link to `/privacy` once it exists.
