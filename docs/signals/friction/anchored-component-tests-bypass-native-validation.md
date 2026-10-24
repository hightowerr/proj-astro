# Friction — anchored component tests bypass native form validation

**Date**: 2026-10-23. **Feature**: booking-error-banner (UC-6, #84). **Phase**: VERIFY.
**Root cause layer**: CODEBASE.

## What happened

The UC-6 anchored tests drive submission with `fireEvent.submit(form)`, following the UC-1 precedent. That
dispatches the submit event directly and skips the browser's constraint validation, so `handleSubmit` runs
with the `required` name, phone and email inputs empty.

A real browser does not. The independent verifier confirmed in the browser that clicking **Confirm booking**
with those fields empty focuses the first invalid input and never calls the handler. The slot-required banner
therefore does not appear until the customer has filled their details.

## Why it matters

The behaviour under test is correct in both environments, and #84 is about the slot rather than the details,
so this changed no verdict. But the suite tests a submission path the customer cannot take. It would not
catch a regression that moved the slot check behind native validation, and it means every TC step in a
browser has to be driven differently from its anchored counterpart — the verifier had to fill the details
first to reach the screen the criterion describes.

## Why it was not caught earlier

`fireEvent.submit` is the established pattern here, inherited from `uc-1-availability-form.test.tsx`, where
the form has no `required` inputs and the two approaches are equivalent. The pattern was reused without
re-checking the assumption that made it safe. Compare `recorder-assets-escape-lint-ignore.md`: a convention
that held in its original context broke silently when the context changed.

## Suggested fix

For a form with `required` inputs, click the real submit button after filling the required fields, so the
test traverses the same gate the customer does:

```ts
fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Test" } });
// ...phone, email
fireEvent.click(screen.getByRole("button", { name: "Confirm booking" }));
```

Keep `fireEvent.submit` only where the handler is the unit under test and native validation is not part of
the behaviour. Worth a note in `code-standards.md` if a second form test hits this.

## Related

- Verdict and full evidence: `docs/shaping/booking-error-banner/verify-v2.md`, trajectory flag 1.
- Pattern: `criterion-must-walk-the-defect-path.md` — the same family of problem. A criterion can reach the
  rule by a route the user never takes.
