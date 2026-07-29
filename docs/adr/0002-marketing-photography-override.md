# Allow lifestyle photography on marketing surfaces

The landing page is a sales surface with different goals to the product UI. Brand non-negotiable #10 bans all photography across ShowUp. This works for the dashboard (data-dense, operational) but starves the landing page of the emotional context that helps independent service providers see their world reflected back. A barber seeing a busy barbershop creates resonance that a product vignette cannot.

## Considered Options

1. **Product vignettes only** (current rule). Consistent with the no-photography brand constraint. Clean, on-system, no licensing concerns. But the landing page reads as a tool demo rather than a sales page — no lifestyle warmth, no aspirational context, no visual variety across sections.

2. **Lifestyle photography on marketing surfaces only** (chosen). Marketing pages (landing page, future campaign pages) may use a mix of lifestyle photography and product vignettes. App surfaces (dashboard, booking page, settings) remain photo-free. Gives the landing page editorial rhythm and emotional range while keeping the product UI clean.

3. **Photography everywhere**. Allow photos in the dashboard and product UI as well. Unnecessary — the product UI is data-dense and doesn't benefit from lifestyle imagery. Adds visual noise to operational screens.

## Consequences

- Brand non-negotiable #10 gains a scoped exception: marketing surfaces may use lifestyle photography alongside product vignettes.
- Photo sourcing, licensing, and optimisation become part of the marketing page workflow.
- The distinction between "marketing surface" and "app surface" must be clear in the codebase — currently this maps to `src/components/landing/` + site chrome vs everything else.
- Product vignettes from the marketing UI kit remain the primary visual language; photos supplement, not replace.
