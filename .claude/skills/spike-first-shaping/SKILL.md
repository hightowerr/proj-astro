---
name: spike-first-shaping
description: Before writing a slice plan, run one spike per unknown against the real codebase, not the docs. Use when shaping any feature whose plan assumes a value exists, a mapping is complete, or the blast radius is small.
---

# Spike first, shape second

A plan that assumes a token exists, a mapping is complete, or a change touches three files will discover
otherwise mid-implementation, when the cost of being wrong is highest. Worse, the issue that asked for
the work often carries the same wrong assumption, so the plan inherits it.

## Use this when

The shape rests on anything you have not personally read in the code. Especially when the issue proposes
its own fix.

## Do

1. **List the unknowns** before writing any plan.
2. **Run one spike per unknown**, against production code and the live schema — never against the design
   docs or the issue text.
3. **Verify blast radius by grep, not by memory.** Find every call site, not the ones you remember.
4. **Test the issue's own proposal.** Ask whether every surface can satisfy its precondition. If one
   cannot, the proposal is a partial fix and the shape must change.
5. **Do not confirm the shape until every spike resolves.** Record the findings with ids, so the plan and
   the verifier can cite them.

## Evidence

- manage-link (#164): the spike found the issue's two proposed fixes both assume a sender can hold a raw
  token, while three of the four surfaces run where none ever existed. It redirected the whole shape.
- Design Consistency wave 1: three spikes, each removing a mid-implementation surprise.
