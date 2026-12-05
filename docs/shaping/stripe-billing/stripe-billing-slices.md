# Slices — ShowUp Pro subscriptions on Stripe Billing (#167)

**Shape:** A. **Use case:** [UC-10](../../use-cases/UC-10-merchant-subscribes.md). **Rigor:** spec-anchored.
**Status per use case:** UC-10 Reviewed. Every slice gate reads `shape:pending`.

## Slices

| Slice | Name | Flows | Affordances | Criteria | Demo |
|-------|------|-------|-------------|----------|------|
| V0 | Migration snapshot repair | none (chore) | — | `pnpm drizzle-kit generate` emits nothing | A new column generates a clean migration |
| V1 | Subscribe with a card | main, 1c, 2a, 2b, 3a, 4a to 4d, 4h, 4i | U1, U2, U4, U5, N1 to N4, N6, N8, N10 (Prices) | AC-90 to AC-98, AC-107 to AC-112 | Test card 4242 on staging unlocks the dashboard |
| V2 | Failed payments and self-serve billing | 1b, 4e, 4f, 4g | U6, U7, U8, N5, N7 | AC-99 to AC-102 | A test-clock renewal fails, the banner opens the portal, the card update recovers |
| V3 | Upgrade during the trial | 1a | U3, U9 | AC-103, AC-104 | A trialing merchant clicks Upgrade and reads "charged today" |
| V4 | Remove Polar | BR-10 | N9, N10 (Polar removal) | AC-105, AC-106 | The app boots with no `POLAR_*` variable set |

## Dependency graph

```
V0 ──→ V1 ──→ V2 ──┐
           └─→ V3 ──┴─→ V4
```

- V1 depends on V0: V1 adds two columns, and `generate` must emit only them.
- V2 depends on V1: it needs the customer id and the event handler.
- V3 depends on V1: the Upgrade link must reach a working Stripe checkout.
- V4 depends on V1, V2 and V3: each replaces a Polar call that V4 deletes.

## Waves

| Wave | Slices | Runs in parallel |
|------|--------|------------------|
| 1 | V0 | — |
| 2 | V1 | — |
| 3 | V2, V3 | Yes. V2 touches the layout banner and settings; V3 touches the dashboard and the subscribe-page copy |
| 4 | V4 | — |

**Critical path:** V0 → V1 → V2 → V4.

## Sliced breadboard

```mermaid
flowchart TB
    subgraph slice1["V1: SUBSCRIBE WITH A CARD"]
        U2["U2: subscribe button"]
        N1["N1: startSubscriptionCheckout"]
        U4["U4: Stripe Checkout"]
        N3["N3: platform webhook"]
        N4["N4: syncShopSubscription"]
        N6["N6: status mapping"]
        N2[("N2: stripe ids")]
        N8[("N8: subscription_status")]
        U5["U5: processing page"]
    end
    subgraph slice2["V2: FAILED PAYMENTS AND SELF-SERVE BILLING"]
        U6["U6: past-due banner"]
        U7["U7: manage subscription"]
        N5["N5: openBillingPortal"]
        U8["U8: Stripe portal"]
        N7["N7: billing emails"]
    end
    subgraph slice3["V3: UPGRADE DURING THE TRIAL"]
        U9["U9: upgrade link"]
        U3["U3: copy variant"]
    end
    subgraph slice4["V4: REMOVE POLAR"]
        N9["N9: heal from Stripe"]
        N10["N10: env without Polar"]
    end
    slice1 ~~~ slice2
    slice2 ~~~ slice3
    slice3 ~~~ slice4

    U2 --> N1 --> U4 --> N3 --> N4 --> N6
    N1 --> N2
    N4 --> N8
    N8 -.-> U5
    N4 --> N7
    U6 --> N5
    U7 --> N5 --> U8 --> N3
    U9 --> U3 --> U2
    N9 --> N8

    style slice1 fill:#e8f5e9,stroke:#4caf50,stroke-width:2px
    style slice2 fill:#e3f2fd,stroke:#2196f3,stroke-width:2px
    style slice3 fill:#fff3e0,stroke:#ff9800,stroke-width:2px
    style slice4 fill:#f3e5f5,stroke:#9c27b0,stroke-width:2px
    classDef ui fill:#ffb6c1,stroke:#d87093,color:#000
    classDef nonui fill:#d3d3d3,stroke:#808080,color:#000
    class U2,U3,U4,U5,U6,U7,U8,U9 ui
    class N1,N2,N3,N4,N5,N6,N7,N8,N9,N10 nonui
```

|  |  |  |
|:--|:--|:--|
| **[V0: SNAPSHOT REPAIR](./V0-plan.md)**<br>⏳ PENDING<br><br>• Regenerate drizzle snapshots<br>• Keep no new SQL<br>• &nbsp;<br><br>*Demo: generate emits nothing* | **[V1: SUBSCRIBE WITH A CARD](./V1-plan.md)**<br>⏳ PENDING<br><br>• Checkout server action<br>• Two Stripe columns<br>• Subscription events on the platform webhook<br>• Status mapping<br>• One live subscription per shop<br>• Sync on return, "You're live"<br><br>*Demo: pay, see "You're live" in under 5 seconds* | **[V2: FAILED PAYMENTS](./V2-plan.md)**<br>⏳ PENDING<br><br>• Billing emails on transitions<br>• Billing portal action<br>• Banner and settings link<br><br>*Demo: failed renewal recovers through the portal* |
| **[V3: UPGRADE IN TRIAL](./V3-plan.md)**<br>⏳ PENDING<br><br>• Dashboard Upgrade link<br>• Trial-aware copy<br>• &nbsp;<br><br>*Demo: trialing merchant reads "charged today"* | **[V4: REMOVE POLAR](./V4-plan.md)**<br>⏳ PENDING<br><br>• Plugin, client and env removed<br>• Heal reads Stripe<br>• &nbsp;<br><br>*Demo: boots with no Polar variable* | |

## Architecture context updates needed (RETRO applies them)

- `architecture-context.md` § Subscription Status: replace every Polar trigger with the Stripe event that BR-3 maps.
- `architecture-context.md` stack table: Billing is Stripe Billing on the platform account, not Polar.
- `env-setup.md`: add `STRIPE_PRICE_ID_MONTHLY` and `STRIPE_PRICE_ID_ANNUAL`; remove the four Polar variables; add the three `customer.subscription.*` events to the platform endpoint list.
