# Component patterns

Default to build, then do / don't. All colors via role tokens.

## Page shell
- Top bar 48–64px: logo, nav, account. Page header: title (20–28px), one line of context, primary action on the right.
- Merge sub-headers into one row where possible (back link · title · tabs · filters).
- Don't: hero banners inside an app; more than two bars above content.

## Buttons
| Type | Look | Use |
|---|---|---|
| Primary | brand-600 fill, white text | the one main action in a view |
| Secondary | surface bg, 1px border-strong | alternatives, Cancel |
| Quiet | bg-subtle or brand-50 fill | repeated per-row actions |
| Text | no border, link color | low emphasis |
| Danger | danger-600 fill | destructive confirm only |
- Height 32–40px desktop, 44 touch. Radius-sm/md, not pills (pills only for filters/tags).
- Verb + object label, ≤ 3 words. No emoji, no gradient, no shadow.
- In cards/forms: action group right-aligned, primary rightmost, consistent everywhere.

## Status, badges, tags
- Small (12px), tint background + 700 text, radius-sm. Optional leading icon.
- Status = icon/word + color (✓ Paid, ! Overdue). Never color alone.
- Only where they carry information. No decorative "New"/"AI" badges.

## Forms
- Label above (14px, medium), helper below (secondary), inline error replaces helper (danger-700 + icon).
- Inputs 36–40px, 1px border, radius-sm/md, focus ring.
- One column; group with small headings; validate on blur and submit; keep user input.

## Tables and lists (prefer over card grids for records)
- Header 12–13px medium, secondary color, sentence case.
- Rows 40–48px, 1px dividers, hover bg-hover. Numbers right-aligned, `tabular-nums`.
- Row actions at the right, quiet style or a "…" menu. Bulk bar appears on selection.
- Mobile: stacked rows with the key value prominent.

## Cards
- Surface bg, 1px border, radius-md, padding 16–24, no shadow unless floating.
- Use for distinct objects, not as the wrapper for every section. Never nest.

## Tabs / segmented controls
- Underline tabs for page views; segmented for compact toggles.
- Active = text color + 2px underline; inactive = secondary text. Arrow-key navigation, proper ARIA.

## Disclosure
- Chevron + label, whole header clickable. Hides secondary detail only — never the main value.

## Tooltips, popovers, legends
- Tooltip: short hint, on hover AND focus, Esc dismisses. Not for essential info.
- Popover: structured content, opens on click, closes on outside click/Esc.
- Legend: avoid — label in place. If unavoidable: behind an info button, real styled samples.

## Feedback
- Toast: 4–6s, one action max. Banner: inline, tint bg + icon. Modal: only for blocking decisions, 480–640px, focus trapped.
- Empty state: what this space is for + one action. No big illustration.
- Loading: skeletons shaped like the content; spinner only for small inline waits.

## Charts
- Neutral axes/gridlines, brand color for the main series, semantic colors only for good/bad.
- Direct labels over legends; bars start at zero; real data only.

## Landing / marketing pages (if needed)
- Left-aligned hero: plain headline that says what it is, one-sentence subline, one primary + one text action, a real product screenshot.
- Sections vary in layout (text + image, table, list, quote with real attribution) rather than repeating 3-card grids.
- No fake metrics, logos or testimonials; leave clearly marked placeholders instead.
