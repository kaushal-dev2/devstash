# Homepage

Roadmap step 38. Track: **fast**. Approving this spec approves building both slices.

## Why

The homepage is the first thing a recruiter sees, and today it's a placeholder with a title and one button. This step brings over the DevStash homepage: what the app does, how it looks, and what it costs in rupees.

## Spec sections to read

- `project-overview.md`: feature K (Homepage); What to port from DevStash; UI/UX Guidelines
- `coding-standards.md`: Money and dates; Tailwind CSS v4 and UI; Ported DevStash files

## Requirements

### Sections, top to bottom

| Section | What it holds |
| --- | --- |
| **Top bar** | Logo, links to Features and Pricing, and the account buttons. Stays at the top while scrolling. A menu button on phones |
| **Hero** | "Stop Losing Your Developer Knowledge", a short text, two buttons, and the picture: scattered tool icons → a small DevStash dashboard |
| **Features** | Six cards: code snippets, AI prompts, search, commands, files and images, collections |
| **AI** | The code window with suggested tags, marked **Coming soon** |
| **Pricing** | The Free and Pro cards, from the API |
| **Last call** | One line and the "Get Started Free" button |
| **Footer** | Logo, working links only, the API status |

### Account buttons

- **Signed out:** "Sign In" → `/sign-in`, and "Get Started" → `/register`.
- **Signed in:** one "Go to dashboard" button in the top bar, hero and last call. The pricing cards point signed-in users to `/upgrade`.
- While the session is being checked, the signed-out buttons show. The page never waits for the API to appear.

### Pricing

- Prices, limits and durations come from `GET /api/billing/plans/`, shown by the same `PlanCard` as `/upgrade`. No price is written in the frontend.
- A line under the cards says that payments run in test mode and no real money is taken.
- If the plans can't be loaded, only that section shows a message.

### Honest text

The original's text sells a real product. This is a portfolio project, so claims that aren't true are changed:

| Original | Here |
| --- | --- |
| "Join thousands of developers…" | "Save your first snippet in under a minute." |
| "Most Popular" badge, "Start Free Trial" | Removed: there is no data and no trial |
| Monthly and yearly switch, $8 and $6 | One price: ₹1,000 for a year |
| "Find anything in milliseconds", "Cmd+K" | "Search titles, content, tags and types from anywhere with Ctrl+K" |
| "Upload and manage files… alongside your code" | Says that uploads are experimental and deleted after an hour |
| AI as a Pro feature you can use | "Coming soon" |
| Data export in Pro | Removed (S10) |
| Changelog, Blog, About, Privacy and Terms, all going nowhere | Removed. Instead: Features, Pricing, API docs (`/api/docs/`), and the source code on GitHub |

### Look and behaviour

- The layout follows the original, using our theme's colours and font so that the homepage and the app look like one product. The blue gradient is kept as the accent.
- **Movement:** the icons drift and avoid the mouse, and sections fade in as they're reached. With the system's "reduce motion" setting on, nothing moves and everything is visible at once. The icons also stop when they're off screen.
- **Keyboard and screen readers:** real headings in order, labelled menu button, decorations hidden from screen readers, and anchors that don't land under the top bar.
- The browser tab says "DevStash: one searchable hub for developers", and the page has a description for search engines and link previews.

## Out of scope

- The "Try the demo" button (step 43). The hero leaves room for it.
- A preview image for shared links, a sitemap, analytics
- New pages (About, Privacy, Terms) and the README (step 40)
- Server-side rendering
- Splitting the app's JavaScript so that the homepage loads less of it (see decision 6)

## Acceptance criteria

- [x] `/` shows all the sections at desktop, tablet and phone widths, with no sideways scrolling and no new console errors.
- [x] Signed out, every "Get Started" button opens `/register`, and "Sign In" opens `/sign-in`. Signed in, they're replaced by links into the app.
- [x] Prices and limits match the API, in rupees. With the API down, the rest of the page still works.
- [x] Every link goes somewhere real.
- [x] No claim on the page is untrue for this project.
- [x] With "reduce motion" on, nothing moves and nothing is hidden.
- [x] The menu works on a phone and by keyboard.
- [ ] All checks, E2E and CI pass. (Checks and E2E pass locally; CI runs on the push.)

## Slices

### 1. The page

**Files (in `frontend/`)**

| File | What changes |
| --- | --- |
| `src/components/homepage/HomeNavbar.tsx` (new) | Top bar with the phone menu |
| `src/components/homepage/AccountLink.tsx` (new) | One button that is "Get Started" or "Go to dashboard", so the choice lives in one place |
| `src/components/homepage/HeroSection.tsx`, `FeaturesSection.tsx`, `AISection.tsx`, `PricingSection.tsx`, `CTASection.tsx`, `HomeFooter.tsx` (new) | The sections. The hero has text and buttons only, until slice 2 |
| `src/components/homepage/SectionHeading.tsx` (new) | The two-line heading with the gradient, which four sections share |
| `src/components/billing/PlanCard.tsx` | Can use a smaller heading, since here it sits under a section's own heading |
| `src/pages/HomePage.tsx` | Puts the sections together |
| `index.html` | Title and description |

**Tests**
- `HomePage.test.tsx` (new): all sections; signed-out and signed-in buttons; prices from the API; the page with the plans failing; no link to `#` alone; the menu opens and closes.
- `router.test.tsx` and `e2e/smoke.spec.ts`: updated for the new heading. Both keep checking the API status, which is now in the footer.

**Risks**
- `/` is used by other tests and by E2E. I'll search for the old heading and button before changing them.
- "Go to dashboard" must still exist for signed-in users, since a test clicks it.

### 2. Pictures and movement

**Files (in `frontend/`)**

| File | What changes |
| --- | --- |
| `src/components/homepage/ChaosAnimation.tsx`, `chaosIcons.tsx` (new) | The drifting icons. The original inserts them as raw HTML; here they're normal components |
| `src/components/homepage/DashboardPreview.tsx` (new) | The small dashboard, using the app's own type colours |
| `src/components/homepage/FadeIn.tsx` (new) | The fade as a section is reached |
| `src/hooks/useReducedMotion.ts` (new) | Reads the system setting |
| `HeroSection.tsx` and the other sections | Use them |
| `src/index.css` | The pulse of the arrow |

**Tests**
- `FadeIn`: hidden until reached, then visible; visible at once with reduced motion, or in a browser that can't tell.
- `ChaosAnimation`: runs, doesn't start with reduced motion, stops off screen, and cleans up when the page is left.

**Browser check:** desktop, tablet and phone widths, signed out and signed in, menu, anchors, reduced motion, console. Then E2E.

**Risks**
- Vitest's fake browser has no `IntersectionObserver` or `matchMedia`, so the code must work without them. That also protects old browsers.
- An animation that never stops drains phone batteries, which is why it pauses off screen.

## Depends on

- 11, 34 (done)

## References

- DevStash (MIT): `src/app/page.tsx`, `src/components/homepage/`
- `context/screenshots/homepage-full.png`, `homepage-full-visible.png`, `homepage-mobile.png`. They show an older purple and pink gradient; the final source code uses blue, which is followed here.

## Decisions (approved 2027-01-02)

1. **Change untrue claims,** as in the table above. A recruiter who sees "thousands of developers" on a student project trusts the rest less.
2. **Keep the AI section, marked "Coming soon".** It completes the layout and shows where the project is going. The alternative is leaving it out until S2, so that the page shows only what works.
3. **Signed-in users can still see the homepage,** with "Go to dashboard" buttons. The alternative is sending them straight to the dashboard, as some products do, but then you couldn't show your own homepage while signed in.
4. **The API status moves to the footer.** It shows that a real backend is behind the page, and E2E keeps using it.
5. **The footer links to the public GitHub repository and the API docs,** and shows no email address. The credit line to DevStash was removed on request (2027-01-02); the credit stays in each ported file and goes in the README (step 40).
6. **No splitting of the JavaScript now.** The homepage loads the whole app's main file (about 700 kB before compression). If it feels slow, it can be its own small step before launch.
7. **No new package, no backend change, no migration.**

## Open questions

- None beyond the decisions.

## Notes from building it

- **While the plans load, two card outlines hold their place** (added on request): a bare "Loading plans…" left the section looking empty.
- **A link straight to `/#pricing` stayed at the top:** the browser looks for the section before React has drawn it. `HomePage` now scrolls there itself once it's on the page.
- `AccountLink` shows the signed-out button until the session is known, so a signed-in visitor can see it change for a moment.
