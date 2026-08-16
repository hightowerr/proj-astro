# Stripe Connect Prefill Capabilities and Compliance for GB Express

Researched 2026-08-14. Ticket: #50. Parent: #49.

## 1. Prefill fields accepted for GB Express

Stripe accepts **any** account information as prefill on `stripe.accounts.create()`. Connect Onboarding will not ask for prefilled information — it only asks the account holder to **confirm** it before accepting the Connect service agreement.

Key constraint: you must prefill **before** creating the first Account Link. After the first Account Link is created for an Express account, you can no longer update KYC information via the API.

| Field | Accepted for GB? | Onboarding question it removes |
|-------|-----------------|-------------------------------|
| `country: "GB"` | Yes (required) | Country selector |
| `business_type: "individual"` | Yes | "What type of business?" step |
| `individual.first_name` | Yes | First name field |
| `individual.last_name` | Yes | Last name field |
| `individual.email` | Yes | Email field |
| `individual.phone` | Yes | Phone number field |
| `individual.dob` | Yes | Date of birth fields |
| `individual.address.*` | Yes | Address fields |
| `business_profile.url` | Yes | Business URL/website field |
| `business_profile.product_description` | Yes | Product description field |
| `business_profile.mcc` | Yes | Industry/category selector |
| `default_currency: "gbp"` | Yes | Currency selector |
| `external_account` (via token) | Yes | Bank account entry step |

## 2. Remaining form after full prefill

After prefilling all fields above (excluding external_account), the Stripe hosted onboarding form for a GB individual Express account still requires:

1. **Identity verification** — passport, driving licence, or national ID scan (Stripe Identity; cannot be prefilled)
2. **Bank account details** — sort code + account number (can technically be prefilled via bank account token, but most platforms let merchants enter this themselves)
3. **Terms of Service acceptance** — Connected Account Agreement (cannot be bypassed)
4. **Confirmation of prefilled details** — review screen, lightweight

The reference repo's claim of "just ID + bank details" remaining is **accurate** for GB.

## 3. Onboarding SLA

Stripe does **not** impose a hard deadline for Express accounts to complete onboarding.

- **Minimal account (country + email only)**: Can exist indefinitely. `charges_enabled` and `payouts_enabled` will be `false` until onboarding completes. The account is not deleted or expired by Stripe.
- **`eventually_due` requirements**: Have a deadline (visible in `requirements.current_deadline`). If not met by the deadline, Stripe disables charges 28 days after and payouts 14 days after.
- **Manual payouts**: GB accounts must pay out within **90 days** of funds being available (2 years for US).

**Implication for ShowUp**: A minimal Express account can be created at shop setup time and sit unfinished indefinitely. This fully supports the deferred onboarding pattern.

## 4. PSD2/FCA for GB

**Account tokens are NOT required for GB.** This is a France-specific PSD2 requirement.

- UK operates under FCA (Payment Services Regulations 2017), which mirrors PSD2 but does not require account tokens for transmitting personal details.
- ShowUp can pass `individual.*` fields directly in `stripe.accounts.create()` without wrapping them in an account token.
- For individual accounts (ShowUp's case), FCA's UBO/director verification requirements don't apply — the individual themselves is the verified party.

**Note on Express deprecation**: Stripe docs now state Express accounts are deprecated for new integrations in favour of the unified account type with `controller` parameters. ShowUp's existing Express integration continues to work. Future migration to unified accounts should be considered but doesn't affect this decision.

## 5. ShowUp delta

**Currently prefilled (4 fields):**
- `country: "GB"`
- `default_currency: "gbp"`
- `business_profile.mcc` (via `getMccForBusinessType`)
- `business_profile.url` (booking page URL)

**Should add (5 fields):**

| Field to add | Source in ShowUp | Question it removes |
|-------------|-----------------|-------------------|
| `business_type: "individual"` | Hardcoded (ShowUp merchants are sole traders) | "What type of business?" selector |
| `individual.first_name` | Better Auth user profile | First name field |
| `individual.last_name` | Better Auth user profile | Last name field |
| `individual.email` | `session.user.email` | Email field |
| `business_profile.product_description` | Derive from `shop.businessType` (e.g., "Hair styling and beauty services via ShowUp") | Product description field |

**Result**: From ~9 prefilled fields, the KYC form shrinks to **ID verification + bank details + ToS confirmation** — roughly 2 minutes instead of 10.
