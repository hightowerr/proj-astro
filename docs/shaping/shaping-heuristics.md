# Shaping heuristics

Heuristics that **add to** the loop document. The loop document is the authority. RETRO removes any
heuristic here that restates a rule the loop already carries.

---

## H1 — Test the issue's own proposed fix against every surface

**Added**: 2026-11-25, from manage-link (#164).

An issue usually proposes its own fix, and a shape that starts from that proposal inherits its
assumptions. Before accepting it, list every surface the behaviour must appear on, and ask whether each
one can satisfy the proposal's precondition.

#164 proposed two fixes, and both assumed a sender can hold a raw token. Three of the four surfaces run
where no raw token has ever existed: the Stripe webhook that confirms a paid booking, and both reminder
crons. Either proposal would have fixed one path and left three broken, with the issue closed.

**The test**: one surface that cannot satisfy the precondition makes the proposal a partial fix, and the
shape must change.

---

## H2 — A decision with an environment half needs an owner action item at SHAPE

**Added**: 2026-11-25, from manage-link (#164).

When a default decision (the D-numbers) introduces an environment variable, a secret, or a provider
setting, the shape records the code half and the owner forgets the other half until deploy.

#164 recorded D5, "a new `MANAGE_TOKEN_SECRET`, required in production", and the first production deploy
still failed. Worse, the environment half later masked the evidence for the code half: once the secret
was set locally, the tests that had detected the defect could no longer see it.

**The test**: for each D-number, ask "does this need a human to set something outside the repository?" If
yes, write it as a named owner action with its environment list, and state which criteria pin the code
half **with that setting absent**.

---

## H3 — Name the persisted copy of anything a message carries

**Added**: 2026-11-25, from manage-link (#164).

A shape that adds a value to a customer message rarely asks where that message is stored afterwards. A
message log, a delivery archive, or a support transcript is a second store that no threat model covered.

#164 hashed the token in its own table and then wrote the raw token into `message_log.rendered_body` for
every message sent, which made a stated postcondition false.

**The test**: for each new value in a message, ask "which tables keep a copy of this body, and who can
read them?" Decide the answer at SHAPE, not at VERIFY.
