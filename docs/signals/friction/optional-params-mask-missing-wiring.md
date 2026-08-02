# Friction: Optional params mask missing wiring

**Feature:** virtual-services
**Phase:** VERIFY (wave 2)
**Date:** 2026-08-02

## What happened

`sendAppointmentReminderSMS` and `sendAppointmentReminderEmail` accepted `isVirtual` and `meetLink` as optional params (`isVirtual?: boolean`, `meetLink?: string | null`). The cron job callers (`send-reminders/route.ts`, `send-email-reminders/route.ts`) never passed these fields. Since they defaulted to `undefined` (falsy), the virtual template branches were dead code at runtime. TypeScript didn't catch it because the fields were optional.

All virtual appointments would have received in-person reminder templates in production.

## Root cause

Optional params on the message functions combined with query types (`HighRiskReminderCandidate`, `EmailReminderCandidate`) that omitted the new fields. No type error because optional satisfies missing.

## Fix applied

Made the fields required on the candidate types. Added `INNER JOIN eventTypes` to both queries. Passed fields through in both routes. TypeScript now enforces completeness.

## Prevention

When adding new conditional behavior to an existing function via optional params, grep for all callers and verify they pass the new fields. Alternatively, make new behavioral params required to force compile-time errors at all call sites.
