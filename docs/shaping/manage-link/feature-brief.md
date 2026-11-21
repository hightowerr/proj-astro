# Feature brief — manage link (#164)

**Source:** GitHub issue [#164](https://github.com/hightowerr/proj-astro/issues/164), found 2026-11-12 during
UC-8 TC5 (#156) on staging. The owner ruled on 2026-11-13 that #164 blocks launch.

**Rigor:** spec-anchored. A manage token is a bearer credential, and the Project Profile lists `auth` as a
spec-anchored domain. The link also opens the refund path, which is payment state.

## Problem

A customer books, receives a confirmation email and SMS, and closes the page. The customer then cannot cancel.
The confirmation message links to the booking page, which offers no cancel control. Cancel lives at
`/manage/<token>`, and only the original confirmation page links there.

A customer who cannot cancel cannot claim a refund before the cutoff. The merchant keeps a deposit the policy
says the customer may reclaim.

## Outcome

- A customer reaches a cancel control from the confirmation email or SMS.
- The link works at any time before the appointment, not only in the first session.
- Tokens stay hashed at rest.

## Not in this feature

- Cancellation and refund messages (#157). This brief fixes the route to cancel, not the silence after it.
- Self-serve reschedule.
- Rate limits on the manage routes (JSM audit B6).

## References

- Use case: UC-9 (this wave writes it)
- Spike: [spike.md](./spike.md)
- Shape: [manage-link-shape.md](./manage-link-shape.md)
- A3: [a3-manage-link.md](./a3-manage-link.md)
