# Sambramo — brand website (sambramo.in)

The public website for Sambramo: what the app does, for the families who host
celebrations and for the masters (partners) who deliver them. **Nothing is
booked or priced here.** Every call to action sends people to the apps:

- **Sambramo** (customers) — `com.sambramo.app`
- **Sambramo Partner** (partners) — `com.sambramo.partner`

Branch `web/brand`, worktree `D:\EVENTEASE\sambramo-brand`. It replaces the
earlier `web/v2` (Astro, Oct 2026) and the unfinished `web/v3` start.

## Run it

Node 22+.

```bash
npm install
npm run sync      # pull the product's data from the app checkout (../EventsEase_start)
npm run dev       # http://localhost:4321
npm run build     # astro build, then scripts/check-site.mjs (the gate — fails on any problem)
npm run preview   # serve dist/ on http://localhost:4330
```

Screenshots (headless Edge, one route per launch — this machine has 3.9 GB RAM):

```bash
MSYS_NO_PATHCONV=1 node scripts/shoot.mjs / shots/home.png --desktop --full
MSYS_NO_PATHCONV=1 node scripts/shoot.mjs / shots/home-m.png --mobile --full --dump
MSYS_NO_PATHCONV=1 node scripts/shoot.mjs / shots/demo.png --to "#try .demo-box" --eval "document.querySelector('[data-go]').click()" --wait 5000
MSYS_NO_PATHCONV=1 node scripts/shoot.mjs /og public/og.png --size 1200x630   # the share card
```

Checks to run after a layout change (all need `npm run preview` on :4330):

```bash
MSYS_NO_PATHCONV=1 node scripts/measure.mjs            # every page's height in screens, phone + laptop, tallest sections
MSYS_NO_PATHCONV=1 node scripts/check-interact.mjs     # clicks every switch, arrow, dropdown and search box; must say 34/34
MSYS_NO_PATHCONV=1 node scripts/audit-buttons.mjs / /partners …   # no button that does nothing
MSYS_NO_PATHCONV=1 node scripts/shoot-mobile-sheet.mjs shots/m.png "/|--to|#days" …    # phone contact sheet
MSYS_NO_PATHCONV=1 node scripts/shoot-desktop-sheet.mjs shots/d.png "/|--to|#days" …   # laptop contact sheet
```

## Less scrolling, nothing left out

Every word stays in the HTML (search engines and the gate read it), but long
content is folded into three shapes, wired once in `components/Interact.astro`
and styled in `styles/global.css`:

- **`.rail`** — a row you swipe, drag or step through: `<div class="rail" data-rail>`
  around a `.rail-track[data-rail-track]`, then `<RailNav label="…" />` (count,
  progress bar, arrows; hides itself when everything fits). Set `--rail-col`
  for the card width.
- **`.seg` + `[data-tabs]`** — a switch that shows one `[data-pane]` at a time.
  `data-tabs="phone"` switches only on a phone and shows every pane on a laptop.
  A `[data-tab-go]` link flips its switch; a `#hash` inside a closed pane opens it.
  `home/Duo.astro` pairs whole sections behind a sticky switch.
- **`details.fold`** — a dropdown that opens smoothly; `data-fold-phone` is a
  dropdown on a phone and a plain open heading on a laptop (the footer);
  `[data-fold-all]` opens or closes every dropdown in its `[data-folds]`.

## The product's words come from the app — never retype them

`scripts/sync-from-app.mjs` bundles the app's own modules with the app's own
esbuild and writes `src/data/app.json`:

| What | From the app |
|---|---|
| 35 services, their groups, labels and one-liners | `src/customer/data/trades.js` |
| 18 categories, 438 occasions, what each needs (`must` / `often`) | `src/customer/data/occasions.js` + `templates.js` |
| The questions the app asks per service, with the partner's option labels | `prefSpecs.js` `specFor` + `lib/needs.js` (resolved the way `PrefPanel` does) |
| Essential / Signature / VIP lines | `prefSpecs.js` `experienceFor` |
| Cancellation, Terms, Privacy, Supply rules (version stamped) | `src/customer/data/policies.js` |
| Partner agreement cards + full terms (version stamped) | `src/config/partnerTerms.js` |
| Legal entity + grievance disclosures | `src/config/legal.js` |
| Icons | the app's `lucide-react`, rendered to SVG |
| 3D art and Manrope (never a logo or app icon) | copied files (`public/art`, `public/fonts`) |

**Re-run `npm run sync` whenever the app's catalogue, policies or partner terms
change.** The build gate checks every policy line appears on its page word for
word, so a stale sync can't ship quietly.

## Brand rules (Mohan's, from the app — keep them)

- **Pure white ground.** Separation comes from hairlines and violet-tinted
  shadows, never grey. **No dark cards** — tinted cards are very light.
- **The colour is the Sambramo splash (Mohan, 30 Nov 2026).** The home hero
  and the closing band are the splash's flat royal amethyst `#5B21A8` — no
  gradient, white type (9.4:1) — with its loader rings (`#C4A7FF`, `.rings`)
  as the one motif and its highlighter (`#FDE68A → #F9A8D4`) under key words.
  Everything else is white with light-amethyst tints; brand `#6A2BD9`; light
  mint + emerald only for money and trust. **No orange anywhere** — the old
  coral sunrise was the app's Home header, not the brand; `check-site.mjs`
  fails the build on any orange hue (hex or rgb) or the retired sunrise reds.
  One named exception: the app's own Home screen inside the phone
  (`components/app/AppHome.astro`, Mohan 1 Dec: "keep the same orange of how
  the main screen is") keeps its coral sunrise; those colours live only in
  `.app-home` rules, and the gate fails if `.app-home` appears outside a phone.
- **The type is the splash's, in Manrope only (Mohan, 30 Nov 2026).**
  The NAME style (Manrope 800, uppercase, +.045–.06em, faint white bloom on
  purple — `.splash-word`) sets SAMBRAMO in the header and footer, the hero
  statement, times and labels. The LINE style (Manrope 500, −.005em) is the
  body; headings are the same line set heavy (800, −.01em, never squeezed).
  The LEAD WORDS get the splash highlighter box (`.hl`, #FDE68A → #F9A8D4,
  dark ink). The hero copies the splash's composition and timing: statement
  lands 120 ms, "Event Booking" lights at 900 ms, the tagline rises at 950 ms.
  No other face — `check-site.mjs` fails on any (Noto Sans Kannada is allowed
  only for ಸಂಭ್ರಮ, which Manrope cannot set). The name is text, never an image.
- **"Book now" is the hook (Mohan, 30 Nov 2026).** Every main button says
  **Book now** (hosts) or **Join as a master** (partners) — `BookNow.astro` —
  and leads straight to the download: Android → Google Play (or a direct APK
  when `PUBLIC_APK_CUSTOMER` / `_PARTNER` is set), iPhone → the App Store once
  a listing exists, a laptop → the chooser with both badges and a QR code. Its
  href is the smart link (`/app`, `/partner-app`), which does the same routing
  for QR codes and no-JS visitors. `check-site.mjs` fails any Book/Join CTA
  that does not lead to the app. Prove it: `node scripts/probe-book.mjs / ".cta-row [data-book]" android|iphone|desktop`.
- **Both stores, official badges.** "Download on the App Store" and "GET IT ON
  Google Play", with Apple's mark (Simple Icons, CC0) and the four-colour Play
  mark. There is no iOS build in the app repo, so the App Store badge says
  "Coming soon" until `PUBLIC_APPSTORE_CUSTOMER` / `_PARTNER` are set.
- **One theme on every page.** Every page opens on the splash band
  (`.top-band`, flat #5B21A8) under a transparent header; the name is always
  set as the mark — a build step (`astro.config.mjs`, markBrand) wraps every
  "Sambramo" in page text in `.tm` (SAMBRAMO, Manrope 800, tracked), and the
  gate fails if one is missed.
- **The app, working.** `AppPhone.astro` plays one complete booking in 14 of
  the app's screens, starting on Home, never the splash (Home → occasion → date → guests & place → plan →
  preferences → masters → keep your phone away → live board → compare → pay →
  My Bookings + invitation → event day → done), with captions, progress and
  controls; the hero autoplays it, How it works shows it with a step list.
  Check every screen: `node scripts/shoot-steps.mjs / shots/steps.png`.
  Its Home is the app's real screen: `AppHome.astro` is Home.jsx class for
  class, drawn at 390 px and scaled into the phone.
- **The app's own cards, in Tailwind (Mohan, 1 Dec).** `components/app/` holds
  the app's UI on the site, written with the app's Tailwind classes (Tailwind
  3.4.19, the app's version): `AppCard` (ui/art.jsx Card — categories,
  occasions, services), `Spotlight` (ui/Spotlight.jsx), `AppHead` (the sunrise
  head), `AppHome` (the walkthrough's Home) and `AppLive` — the app's real Home
  in a phone the visitor can use (doors, 3D icon row, the cards two at a time
  in a two-row slider, the spotlight, all scrolling inside the phone), shown
  by `home/TryApp.astro`. Every phone section uses one format,
  `PhoneBand.astro` (the home hero's: splash band, caps statement, tagline,
  Book now + badges, the other-app card, ticks, phone on the right) — the home
  hero, TryApp and the /partners hero. **The app's UI only ever appears inside a phone**
  (Mohan, 1 Dec: "do not spread it across the website"); the pages around the
  phones keep the site's own design. Utilities are scoped under
  `.app-ui` (`important` in tailwind.config.mjs) with preflight off, so they
  cannot restyle the site's own classes. The 3D marks, pictograms, HD art,
  family tones and spotlight hooks all come from `npm run sync`.
- **Razorpay, with its real logo (Mohan, 1 Dec).** `PaySecure.astro` shows
  "Payments secured by Razorpay" with the app's own `ui/RazorpayLogo.jsx`
  (path for path from razorpay.com, synced as `app.json → razorpay`) on every
  service page, /safety, the home money section, the footer of every page and
  the phone's pay screen. It is the only brand mark the site draws; the gate
  fails any inline SVG labelled SAMBRAMO. Card-network and UPI marks are not
  shown (the app does not show them; each has its own usage rules).
- **The partner app, working.** `<AppPhone app="partner" />` plays 7 partner
  screens (trade → listing → ID check → a request arrives → paid & confirmed →
  calendar → earnings) in the same player, on /partners#partner-app.
- **No logo, anywhere (Mohan, 30 Nov 2026: "never use any logo for Sambramo").**
  No app or launcher icon, no symbol, no designed wordmark lockup, no favicon
  mark (the tab icon is deliberately empty, `data:,`), no apple-touch icon, no
  logo in structured data. The name is text in the splash's type — `src/components/SiteName.astro`.
  `check-site.mjs` fails the build if any of these come back. Tagline in Title
  Case: *Event Booking Done In Minutes*.
- **Emotion first, product second.** The home page opens on the feeling
  (“Be in the photos, not on the phone.”), shows the moments the usual way
  steals, then retells the same day the Sambramo way with the visitor's own
  name in it; the partner side gets “Before sunrise”. Scenes are written to
  *you* — never as quotes from customers, which Sambramo does not have yet.
  The two emotional faces are the ones the app's invitations already load:
  Playfair Display italic (`.feel`) and Dancing Script (`.hand`) — for those
  lines only; Manrope does everything else.
- **Characters are the app's 3D art** (`src/customer/art`), on white. On the red
  hero they sit in round white stickers. Promo art is never copied — it carries
  invented ratings and prices.
- Customer-facing copy says **master**; the programme is **partner**.
- **Never a directory.** The site shows the request → live replies → offer
  board flow; it never lists vendors.
- Partner locations are never shown, not even decoratively.
- Nothing copied from other marketplaces — layout, palette or words.

## Honesty rules (enforced by `scripts/check-site.mjs`)

Sambramo is pre-launch, so the site must not contain invented counts of
customers/partners/bookings, ratings or stars, “India's first/best”-style
superlatives, social proof (“trusted by…”), prices other than ₹0 outside the
policy pages, “Book now”-style booking language, or a customer city other than
Bengaluru. The live request preview on the home page says it is a preview, uses
no master names, faces or prices, and sends nothing.

## Pages

| Route | What |
|---|---|
| `/` | Splash-purple hero (“Be in the photos, not on the phone.”) with the app playing · *Sound familiar?* (moments the usual way steals) · *The day, as it should be* (personalised, hour by hour, dawn to dusk) · problems ↔ solutions for hosts **and** partners · live request preview · occasions + two doors · scroll-driven journey · money held · features · *Before sunrise* (the masters) · partner band · ಸಂಭ್ರಮ · download · *Go celebrate* sign-off |
| `/celebrations`, `/celebrations/[id]` | 18 categories, all 438 occasions with what each needs; instant search |
| `/services`, `/services/[slug]` | 35 services; each page shows the app's real questions, levels and occasions |
| `/how-it-works` | One booking seen from both sides (host · Sambramo · master) + the 14-screen app walkthrough with a step list |
| `/rewards`, `/refunds`, `/faq`, `/invitations` | Welcome cards + refer & earn + credit · a “what happens to my money?” picker · every FAQ · invitations & RSVP — all from the app's own constants and policies |
| `/app`, `/partner-app`, `/download` | Smart links behind every QR and Book now; both apps on both stores |
| `/partners` | The partner pitch, how a job works, all trades, how to join, the agreement's rule cards, FAQ |
| `/safety`, `/about`, `/help`, `/download` | Trust, the name and principles, contact + FAQs, both apps |
| `/legal`, `/legal/[doc]`, `/legal/partner-agreement` | The app's policies, word for word |

## Before going live

1. **The Play Store listings must exist** — Book now and every Google Play
   badge open `play.google.com/store/apps/details?id=com.sambramo.app|partner`.
   Until they are live, set `PUBLIC_APK_CUSTOMER` / `_PARTNER` to a signed
   release APK URL so Android visitors get a direct download instead (never a
   debug or `--dev-auth` build). iOS: no build exists — the App Store badge
   stays "Coming soon" until `PUBLIC_APPSTORE_*` are set.
2. **Fill the legal blanks in the app, then `npm run sync`:** the Grievance
   Officer's name and phone (`policies.js` GRIEVANCE — the gate warns while
   `[...]` placeholders remain), and the entity's legal name, CIN, GSTIN and
   registered office (`config/legal.js` ENTITY). The policies themselves are
   marked “drafted, not reviewed by counsel” in the app.
3. Deploy only to the new Vercel account (mohanias2022-3920), as a project of
   its own — never the app's `sambramoh` project. Framework preset: Astro;
   `vercel.json` sets the build, headers and redirects.
