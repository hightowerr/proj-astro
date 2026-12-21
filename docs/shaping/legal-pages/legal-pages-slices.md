# Slices — legal pages (#175)

**Shape:** B. **Rigor:** spec-first. All three slices are independent: **one wave, run in parallel.**

| Slice | Name | Parts | Criteria | Demo |
|-------|------|-------|----------|------|
| V1 | Terms and privacy pages | B1, B2, B3, B5, B9 | AC-LP-01 to AC-LP-06 | Set a file to `status: published` locally; /terms renders. Back to draft: 404 |
| V2 | Contact page and one support address | B4, B8 | AC-LP-07 to AC-LP-09 | /contact shows support@showup.dev; the processing-page link matches |
| V3 | Consent points | B6, B7 | AC-LP-10, AC-LP-11 | Register page and booking page show the lines and links |

**Wave input (owner):** fill the placeholders, register with the ICO, get the review (D1), then flip both
files to `status: published` in a follow-up commit. Until then the pages stay not-found, as today.

**Architecture context update (RETRO):** add `src/content/legal/` and the publish switch to architecture-context § Non-Obvious Routes.
