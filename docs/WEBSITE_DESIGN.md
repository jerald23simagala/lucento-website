# Lucento website design

The website's design rules and system. The 2026-11-08 reimagination made the site one page for the whole product,
plus the privacy policy (`/privacy`) and the terms (`/terms`). The interactive demo was retired the same day
(owner); `/demo` and `/how-to` redirect home. Pages that must exist for other reasons also stay: `/delete-account` (Google Play's web deletion
requirement; the app links to it), `/auth/confirmed` (the sign-up email lands there) and `/join` (2026-11-30: a Lucento
Shared invitation's QR code and link point at `/join#<code>`; when the app can't open the link itself, this page offers
Open in Lucento on Android and explains elsewhere. The code after `#` is read only in the browser and never sent; the
page is noindex and out of the sitemap; `src/lib/join-link.ts` holds the app's intent contract).

The homepage stays the one page for the whole product. Beside it, since 2026-12-06 (owner), are **feature guides and
free tools** that answer specific searches (see *Guides and free tools*). The site carries **no ads** (owner,
2026-12-06); that is a decision about the website, not a promise about the app's Free plan.

## Permanent principles

1. **Typography first.** Headings carry the page: Inter at 800 with tight negative tracking, uppercase tracked
   eyebrows, generous line height for reading. The owner's ApplyFast site is the reference for this treatment.
2. **The product is the picture.** Real app screens come before any illustration. Every screen on the site is a
   capture from the app (see *Screens* below), shown in **dark mode** (Sunrise, dark; owner, 2026-11-08) except in the
   theme switcher, inside the **one phone template**: a light device frame (owner review 3: the screens are dark, so the
   frame stands apart from them on day and night grounds; `--color-device`, `--color-device-edge`) with a mock status
   bar (9:41, signal, Wi-Fi, battery, camera hole) in the colour of the screen's top edge. Never mock up UI the app doesn't have.
3. **Real screens wherever possible.** If a feature can be shown with a capture, show the capture. When a web element
   restates app behaviour (the Type your way replica, the Shared table), it must match the app exactly: the app's own
   strings, flow, palette and figures (the demo month), and a replica says it is one.
4. **No generic SaaS template.** No hero split into copy-left/phone-right, no paragraph-heavy card grids, no logo
   walls, no testimonials we don't have. (The feature cards are identical one-liners on purpose: principle 6.)
5. **No decoration for its own sake.** No gratuitous gradients, glowing borders or glassmorphism. The app's own
   panorama grounds the hero and the closing band. Drawn art is allowed when it explains a feature (the Shared hands)
   and never shows amounts or UI the app doesn't have.
6. **Quiet feature cards (owner review 3, 2026-11-08).** The Features section stays low in intensity: identical
   cards, each an icon (`FeatureIcon`), the feature's name and one line, in a 3 × 4 grid (1 column on phones, 2 from
   48em, 3 from 80em: columns step up only where each line fits on one row). The whole card is the link (one focus stop, a card-sized touch target). Everything else, the real
   screens and the full copy (a currency ledger, the AI tiers, two lanes for offline and online, the privacy ledger),
   opens only on click, in a dialog. Type your way is the first card; its dialog holds the working replica.
7. **Whitespace is a tool.** Sections breathe (`--section`), and a section holds one idea.
8. **Editorial hierarchy.** Eyebrow → headline → lede → proof. Alternate compositions; let one element lead.
9. **Motion tells the story or stays still.** Allowed: the hero's one-time rise, single light sweep, slow float
   and drift of the supporting phones and gentle scroll parallax (transform only; paused off screen), the theme
   crossfade, the replica's rows arriving and its screen change after Save, a dialog rising into place, the newest
   Shared row lighting on both phones, the foldable in Tablets and foldables opening once as it arrives (owner,
   2026-11-27; folded only while below the screen, so nothing waits and nothing is hidden without JavaScript). Since 2026-11-13/14 (owner: keep the original layout, add
   effects) also: the section heads below the first screen easing in once (`Reveal.astro`, on the motion tokens;
   nothing on the first screen waits; nothing is hidden without JavaScript or from keyboard focus), cards lifting on
   hover and answering a press (hover only on devices that hover), and the hero's warmer light and deeper phones. Not
   allowed: other decorative scroll reveals, parallax for its own sake. Everything respects `prefers-reduced-motion`.
10. **Every section has a job.** If you can't say what a section proves, cut it.
11. **Mobile is designed, not shrunk.** The hero becomes a swipeable phone with a scrolling tab row; the replica
    sits between its heading and its steps, so the phone is in view as you tap; cards stack; dialogs become bottom
    sheets; the comparison table becomes labelled rows; the menu folds. Check 320, 360 and 390 px wide, and text at
    200 %. Nothing may spill out of its section, card or dialog (an e2e check).
12. **Performance over animation.** Zero layout shift, no animation library, a few KB of JavaScript (menu,
    dialogs, the replica; the app font for the replica loads only as it comes near),
    CSS inlined, fonts self-hosted and preloaded. Budget: Lighthouse mobile ≥ 95 on every category.
13. **Show what Lucento does, not every detail of how (owner, 2026-11-08).** The site sells desirability, not a
    blueprint: the hero shows three screens, not all of them; each screen appears once where it tells its story; Ask
    Lucento, the credit-card mechanics, the full Shared rules and the inner workings of entry and sync are told by
    benefit, not by full screens or complete flows. Screens the site doesn't use are deleted from `public/screens`, so
    they aren't published at all.
    No dialog shows a screen flat and whole (`Phone` `treatment`): `window` (the story at the top, the rest fades),
    `focus` (one region sharp, the rest soft), `angle` (turned in space) and `lift` (key pieces raised out of a soft,
    dim screen; Multicurrency and Budget). Pairs are window + angle; single phones are focus or lift; the theme
    switcher is angled. Dialog screens stop at 560 px files. The footer says "App screens © Lucento".
    The tablets band follows the same rule (owner, 2026-11-27): every device there uses `focus`. The band sells the
    layout, so what makes the layout legible stays sharp (owner, 27 Nov): the navigation (the rail; the folded phone's
    dock), each pane's header, and one story region per pane (the tablet's budget card and budget year, the foldable's
    net worth and the wallet it opened, the folded phone's net worth). Its softening is lighter than the dialogs':
    1.5 px, dimmed to 92 %, against 3 px and 80 %. Its files stop at about twice the largest width a device is shown at:
    tablet 1200 px (600), foldable 840 px (420). The folded phone keeps the dialogs' 560 px cap.
14. **Premium, modern, confident, honest.** Every claim is checked against the app; signed amounts use U+2212; Pro
    features are tagged Pro; limits are the app's exact numbers. The demo month's figures are shown unlabelled, the
    same rule as the Play screenshots (owner, 2026-11-27).

## System

- **Tokens:** `design/horizon.tokens.json` → `src/styles/horizon-tokens.css` (`npm run tokens`; `npm run verify` fails
  if stale). Lucento's palette is kept: Crest Blue ramp (600 = the logo's #154DFD), ivory paper #FFFDF5, midnight
  #0B1229 for night bands (`.theme-night`), sunlight #FFC928 for eyebrows on night. Never hard-code a colour in a
  component; the only literal colours are the five app themes' own values in `src/data/content.ts`.
- **Type:** `--font-sans` is Inter (self-hosted `@fontsource-variable/inter` latin, plus an 8 KB currency subset for ₱;
  metric-matched Arial/Roboto fallbacks). Scale: `display` (h1), `headline` (h2), `title-lg` (feature heads),
  `title`, `eyebrow`, `lede`, `body`, `caption`, `figure` (prices, amounts; tabular figures).
- **Stylesheet:** `src/styles/site.css`, inlined by `src/layouts/SiteLayout.astro` with the tokens and font faces.
  Keep styles there, not in component `<style>` blocks (the build defers external stylesheets).
- **Components:** `src/components/site/` — `Header`, `Footer`, `PlayCta` (status until `site.playListed`), `Phone`
  (the phone template: frame + `StatusBar` + screen), `StatusBar` (colours from `src/data/screen-tops.json`, written
  by `node scripts/screen-tops.mjs` after screens change), `HeroStage` (the hero's five-phone composition), `ThemeStudio`,
  `TypeDemo` (the Add transactions replica), `FeatureIcon` (card icons), `SharedArt` (the two hands),
  `Dialog` + `DialogScript` (feature details and the plan comparison), `Pricing`, `GuidePage` (the guides and tools).
- **Content:** `src/data/content.ts` (screens, themes, foreign wallets, FAQ — each with its source in the app),
  `src/data/plans.ts` (approved plan copy; limits mirror the app's `PlanCatalog`), `src/data/guides.ts` (the guides and
  tools, in the order the footer and the "more" lists show them).

## Homepage structure

1. Hero (light): headline, the Google Play status (until `site.playListed`) and a link to the features, then the
   product stage: the **Dashboard** sharp in the centre; **Budget** and **Wallets** beside it, smaller and cropped to
   about two thirds; from 64em two peripheral phones (Transactions, Goals) far out, small, dimmed and out of focus.
   The phones rise out of the app's landscape. On phones: the Dashboard, with Budget and Wallets peeking from the
   edges. No carousel, tabs or captions that enumerate the app (owner, 2026-11-08).
2. Themes ("Make Lucento yours", straight after the hero): the real Wallets gallery in all five themes and both modes
   (radio buttons + CSS `:has()`; Midnight forces dark).
3. Features: twelve identical cards, each opening a dialog with its screens and full copy: **Type your way** (the
   working replica of Add transactions: send a three-line message, give the shampoo a category, save, and
   Transactions shows the rows with the month's totals moved) · Wallets and net worth · **Wallet customization** (kinds,
   logos, default wallet, and Adjust balance, which trues a wallet up with one recorded adjustment) · Budgets · Bills
   and schedules · **Debts and loans** (suggested amortization from rate and term, interest estimate, reminder date
   that schedules the payments, installments paid; cards' limit and billing days) · Savings goals · Insights ·
   **Multicurrency wallets** (Pro) · **Lucento Shared** (Pro, the two hands) · Works offline (points to every send path
   and the policy) · **Security and privacy** (owner review 3): lock, hide amounts (a real switch between two captures
   from one run), recents, backups, and what leaves the phone in the policy's words (every send path, linked to
   /privacy). Links to a dialog (`/#about-debts`) open it as a modal.
3b. Tablets and foldables (owner, 2026-11-27, approved from a preview; `LargeScreens.astro`): the app's wide-window
   layout in three real captures, in the phone template's light frame family on one floor: a tablet held sideways
   (the Dashboard with Milestones open; captioned "The budget year is Pro"), a foldable unfolded in landscape (Wallets
   with a wallet open; its right half swings open once as the band arrives) and the folded phone (the Dashboard: the
   hero's own `s-dashboard`, so no capture is published twice). The
   copy says "Hold a tablet, or a foldable that opens like a book, in landscape": a Galaxy Z Fold or a smaller tablet
   held upright keeps one pane, and a flip phone opened sideways (under 480 dp tall) keeps the phone layout
   (lucento-android `NavLayout.kt`, split from 804 dp; read on a real Galaxy Z Fold7 and Fold8, KNOWN_ISSUES WW-5).
   The unfold runs on `--dur-hero`. Every screen in the band is lightly soft except its navigation, its pane
   headers and one story region per pane (principle 13).
   Not in the header
   (it isn't a section people jump to). Goes live only with an app release that has the split screen (PR #158).
4. Pricing: Free, Pro and Pro Lifetime. Pro opens on yearly with its saving (Save 33%, ₱598 less than monthly for a
   year, computed from the prices); Lifetime has Pro's premium treatment in gold. What happens after buying and if
   Pro ends; the full comparison opens in a dialog. Nothing on the site promises "no ads" (ads may come to Free;
   the app's policy dropped the line too, e2e enforces it).
5. FAQ: accordions grouped by Using Lucento, Your data, Plans and payment (FAQPage structured data).
6. Final call to action (night): the Google Play status and the plans; then the footer (privacy, terms, deletion,
   contact).

The header lists the sections in page order (Themes, Features, Pricing, FAQ; currencies and Shared are features,
owner review 3) with the Play
status from 45em (720 px), so tablets held upright and foldables get the links too; phones get an icon menu. The
breakpoint is in em, so with larger text the menu returns at a proportionally wider window.

## Guides and free tools

Added 2026-12-06 (owner: feature pages and free calculators, no ads). Each page answers one search plainly, then
shows how Lucento does it. They are answers, not doorway pages: a reader who never installs the app still leaves with
what they searched for.

| Page | Answers |
|---|---|
| `/offline-budget-app/` | A budget app that works without an account, the internet or a bank login |
| `/receipt-scanner/` | Reading receipts and statements on the phone (Lucento Scan) |
| `/bill-tracker/` | Bills lined up before they're due (schedules, Upcoming, Safe to spend) |
| `/loan-tracker/` | Tracking a loan's installments to the last one |
| `/multi-currency-budget-app/` (Pro) | Several currencies, one total, at the rates you were given |
| `/shared-budget-app/` (Pro) | One budget for two people on two Android phones (Lucento Shared) |
| `/loan-calculator/` | Monthly amortization, total interest and the month-by-month schedule |
| `/budget-calculator/` | The 50/30/20 split of take-home pay, or your own percentages |

- **One frame:** `GuidePage` gives every page the same parts in the same order: breadcrumb, eyebrow, headline, lede,
  the Play status and facts, the art, the page's own sections, five or six questions under the page's own heading
  (with FAQPage structured data), "Keep reading" (the page's three closest pages, from `related` in
  `src/data/guides.ts`; every page is someone's closest, and the footer, which marks the current page with
  `aria-current`, lists them all) and the closing call to action with the page's own line. Titles are at most 64 characters and end " | Lucento"; descriptions are 100–170
  characters.
- **Tools come first** (critic rounds 1–2): a tool's hero is only the breadcrumb, headline and one sentence, so the
  calculator starts on the first screen; form and result sit side by side from 48em. On phones (below 48em) a one-line
  result is fixed to the bottom of the screen while the form is in view and the result card isn't (`ridingResult` in
  `src/lib/calc-ui.ts`); it takes no room in the page. While it shows, `scroll-padding-bottom` keeps scrolled-to fields
  above it, and a focused field under it is nudged up, also once a scroll that follows a focus settles (WCAG 2.4.11;
  e2e tabs through both forms at 393×430 and 740×360, 100 % and 200 % text). Where it would take more than 30 % of the
  window it steps aside. Tool pages set `interactive-widget=resizes-content` so it stays above the keyboard. The
  payment figure never wraps: its size follows its length (`--chars`) and the card's width (container query units).
  Results speak once per change (never on load), errors speak the field's own message, and struck-through stale
  figures are hidden from screen readers; the stale schedule goes `inert` and its note says it's out of date. The
  schedule is open from 48em and waits for a tap on phones, where Payment (below 36em) and Principal (below 420 px)
  step aside so Month, Interest and Still owed fit.
- **Truth:** each page's header comment names its sources in the app (README, docs/, the homepage's dialogs). The
  same rules as the homepage apply: real screens with a treatment, Pro tagged, no "no ads" promise, U+2212 minus.
- **Amounts are read by the app's rules:** `src/lib/amount-input.ts` ports lucento-android `core/money/MoneyParser.kt`
  (grouping rules, Western and Indian; a comma that can't group is the decimal mark; "1.000" is asked about, never
  guessed; nothing is multiplied by a dropped separator). "." is trusted as the page's decimal mark, the way the app
  trusts the phone's. A sign or code is skipped only when it's the chosen currency's own; another's is named. Messages
  come from `amountMessage` in `src/lib/calc-ui.ts`. The cap is 100 billion (the app takes a trillion).
- **Calculators** work in integer minor units and send nothing. The loan payment is the app's
  `DebtMath.monthlyInstallment` (lucento-android `domain/Debt.kt`) digit for digit: `src/lib/decimal.ts` reproduces Java's BigDecimal (34 digits,
  half up) and `src/lib/loan.test.ts` checks 400 vectors generated by the app's own formula
  (`scripts/loan-vectors/LoanVectors.java`; regenerate with
  `java scripts/loan-vectors/LoanVectors.java > src/lib/loan.vectors.json` if the app's formula changes). The budget
  split gives the leftover minor units to the largest remainders, so the parts always add up to the pay. Without
  JavaScript both pages show a worked example computed at build time and say why it doesn't change.
- **Links in:** the footer's Guides and Free tools groups, a "more" line at the bottom of the matching homepage
  dialogs (debts, multicurrency, upcoming, budgeting, Shared, offline), and the typing replica's "Scan it" line.
- **Open follow-ups:** (1) lucento-android `DemoMonth.kt` seeds the demo car loan's installment by hand (₱634.44, so
  ₱6,344.40 in peso mode) instead of `DebtMath.monthlyInstallment` (₱6,344.53 for ₱120,000 at 24 % over 24 months):
  seed it from the formula, then recapture `f-loan` and `f-schedules`; until then the loan calculator keeps the
  card's monthly row out of focus. (2) The Shared guide shows SharedArt, not a capture: real Shared Space screens need
  two signed-in accounts. (3) Every page shares the homepage's link preview image.

## Screens

All screens are 1080 × 2400 **API 35** captures in peso mode (owner, 2026-11-13: website screenshots come from API 35),
cropped by lucento-studio `qa/crop-screen.mjs` (the real status and navigation bars removed; 400/560/720 px, AVIF +
WebP). Then run `node scripts/screen-tops.mjs`. Last capture: app main ecec362 (after 0.5.20, with android #154's
on-pace demo month) on 2026-11-27, with the demo year's history (`demoHistory`). `f-wallet-rows` comes from a second
`tour-php` run of the same build, because the first run's 12b caught the card gallery (android #165 makes the tour wait
for the rows). `f-bell`, `s-dashboard`,
`f-scan-receipt` and `f-scan-statement` were captured again from 0.5.25 on 2026-12-23, when Lumi replaced the old mascot (the
bell panel no longer shows one). Only files the page shows are published: dialog screens have no 720 px file, and an e2e test checks every
file in `public/screens`.

The emulator: AVD `Lucento_Shots_API35` (medium phone, 420 dpi, `google_apis_playstore` image), 3-button navigation
(`cmd overlay enable-exclusive --category com.android.internal.systemui.navbar.threebutton`), system animations off,
`settings put secure show_ime_with_hard_keyboard 0` (otherwise the keyboard covers onboarding's currency result and
the tour silently stays in dollars), and the clock set to the demo month's day (`settings put global auto_time 0`,
`cmd alarm set-time <ms>` for Sunday 2026-11-08 10:00) so the dates and percentages match the copy (26 % of the month
gone, ₱98.70 a day for 23 days). Install the app fresh before each run. API 35 screenshots in the guest, so no host capture.

- The hide-amounts pair (`f-shown`, `f-hidden`): WebsiteShowcaseTest, one run, so only the amounts differ.
- The demo month, the hero stage and the feature screens: lucento-android `ScreenshotTourTest` with
  `-e demoCurrency PHP -e demoDark true`. "What your net worth is made of" left Insights in 0.5.8, so `f-networth` is
  gone and the Wallets dialog shows the rows view alone, focused on net worth and the assets/liabilities split (the
  card's page stays off the site: principle 13).
- Theme, multicurrency and hide-amounts screens: lucento-android `WebsiteShowcaseTest` with
  `-e websiteShowcase true -e demoDark true` (the theme loop covers both modes). Its foreign wallets use fixed rates; the
  site's figures are the app's own conversions of them.

When the app's UI changes, re-capture and re-crop; never edit a screenshot by hand. lucento-android
`tools/screenshots/capture_marketing.sh` runs the captures (with `demoHistory`, so Milestones has a year to show); each
site screen comes from one shot:

| Site screen | Run › shot |
|---|---|
| `s-dashboard` | tour › `06-home-within-budget` |
| `s-transactions` | tour › `11-transactions` |
| `s-wallets` | tour › `12-wallets` |
| `s-insights` | tour › `14-insights-spending` (Income and expenses at the top) |
| `s-budget` | tour › `15-budget` |
| `s-goals` | tour › `17a-goals` |
| `f-bell` | tour › `06b-home-bell` |
| `f-milestones` | tour › `07a-milestones` |
| `f-wallet-new` | tour › `12g-new-wallet` |
| `f-wallet-rows` | tour › `12b-wallets-rows` |
| `f-loan` | tour › `12c-wallet-loan` |
| `f-wallet-adjust` | tour › `12f-wallet-bank` |
| `f-schedules` | tour › `18c-recurring-schedules` |
| `f-scan-receipt`, `f-scan-statement` | lucento-studio `video/tools/capture/q1_capture.py` › `receipt`, `statement` (`receipt-rows`, `statement-rows`: the 0.5.22 showcase state in pesos, scanning the studio's sample receipt and statement from `q1_assets.py`; 2026-12-02) |
| `l-tablet-milestones` | `capture_tablet.sh` › `t03-home-milestones` (Pixel Tablet 2560 × 1600; status bar 48 px and gesture bar 64 px cropped; 720 and 1200 px) |
| `l-fold-wallets` | `capture_foldable.sh` › `wide-wallets` (2688 × 2016 at 420 dpi; bars from `wide.txt`, 63 and 84 px; 640 and 840 px). Raw captures: lucento-studio `lab/captures/2026-11-27-large-screens/` |
| `f-shown`, `f-hidden` | showcase › `home-shown`, `home-hidden` |
| `mc-rows` | showcase › `mc-wallets-rows` |
| `t-<theme>-<mode>` | showcase › `theme-<theme>-<mode>` |

## Checks before shipping

`npm run verify` (tokens, lint, `astro check`, unit tests, build) and `npx playwright test` (e2e/home.spec.ts covers
the hero stage (Dashboard sharp and centred, Budget and Wallets cropped, no enumerating controls, short on phones), screens kept back are not published, the replica's whole flow and its figures,
every card's dialog (opens, closes, returns focus), the pricing switch and comparison dialog, nothing spilling out of
its section, card or dialog, the phone template, theme switcher, hide-amounts switch, multicurrency figures, pricing cells, FAQ and its structured data,
overflow at 320–390 px with text at 200 %, keyboard, no-JS, reduced motion, CLS, redirects and the other pages;
e2e/guides.spec.ts covers the guides and tools: titles, descriptions, one headline, breadcrumbs, questions and their
structured data, the links between them, phone treatments, overflow, both calculators' figures and errors, and no-JS).
Then the studio's audit (`qa/audit.mjs --lighthouse`) and a blind design-critic round.
