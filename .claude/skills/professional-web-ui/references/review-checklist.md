# Review checklist

Every "no" is a finding.

## Not AI-looking
- [ ] No gradients, glows, glassmorphism, gradient text, blob backgrounds.
- [ ] No emoji icons, sparkle icons, decorative badges, fake stats/testimonials/logos.
- [ ] Not everything centered, carded, pill-shaped or shadowed; no repeated 3-card icon grids.
- [ ] Copy is plain and specific; no marketing filler words or exclamation marks.
- [ ] Sample data looks real and includes edge cases (long text, empty, many items).

## Brand & tokens
- [ ] Only the project's/user's colors, via tokens; no stray hex values or colors from other projects.
- [ ] Brand color limited to primary action, links, selection, focus; neutrals carry the rest.
- [ ] One or two font families, tight type scale, small consistent radii.

## Hierarchy & clarity
- [ ] The screen's job fits one sentence; its key element is the most prominent.
- [ ] Chrome ≤ 15% of desktop height.
- [ ] Nothing said twice; scope of each block is obvious.
- [ ] Labels in place rather than legends; essential info not hover-only.

## Interaction
- [ ] All states designed: hover, focus-visible, active, selected, disabled, loading, empty, error.
- [ ] One primary action per view; action positions consistent.

## Accessibility (WCAG 2.2 AA)
- [ ] Text ≥ 4.5:1 (large ≥ 3:1), control boundaries/icons ≥ 3:1 — checked with scripts/contrast.py.
- [ ] Meaning never by color alone.
- [ ] Keyboard path complete; visible focus; Esc closes overlays.
- [ ] Targets ≥ 24px (44 on touch); reduced motion respected.

## Responsive & technical
- [ ] 1440 / 1024 / 390 px: no horizontal scroll, no clipped or overlapping text.
- [ ] No console errors; fonts have fallbacks; no layout shift.
