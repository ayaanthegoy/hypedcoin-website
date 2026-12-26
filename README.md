# HypedCoin Scanner — marketing website

A static sales site for HypedCoin Scanner. There's no build step: plain HTML/CSS/JS, with three.js, GSAP and Lenis loaded from jsDelivr.

## Preview

```bash
cd hypedcoin-site
python3 -m http.server 8766
# open http://localhost:8766
```

Open it through a local server; double-clicking `index.html` won't work because browsers block JS modules on `file://`.

## Before going live: edit `js/config.js`

| Setting | What to put |
|---|---|
| `APP_URL` | Your deployed dashboard URL. Every "Start free" / "Launch app" button goes here |
| `PRICES` | Pro and Elite prices (monthly, plus the yearly total) |
| `STRIPE_LINKS` | Stripe Payment Links: dashboard.stripe.com → Payment Links → create one per plan and billing period |
| `CONTACT_EMAIL`, `X_URL`, `TELEGRAM_URL`, `DISCORD_URL` | Footer links. Empty ones are hidden automatically |

Buy buttons open **`checkout.html`**, a separate checkout page where the buyer:
1. picks a plan and billing period
2. enters the wallet they log in with, plus an email
3. continues to the Stripe Payment Link

The wallet is sent to Stripe as `client_reference_id`, so every payment shows which wallet to upgrade. Then run `npm run set-plan -- <wallet> pro|elite` in the scanner. Until a Stripe link is set, the checkout shows a "Checkout opens soon" message instead.

The pricing cards and the comparison table match what the app enforces: Free = Pump.fun only with Safety Scores locked, Pro = every tab and score, Elite = Pro + alerts.

## Deploy (free)

- **Netlify:** drag the `hypedcoin-site` folder onto app.netlify.com/drop
- **Vercel:** run `npx vercel` inside the folder
- Then point your domain at it

## Files

- `index.html`: all page content
- `css/style.css`: colours and fonts (tokens at the top), layout, animations
- `js/scene.js`: the 3D particle world (tweet vortex → radar → bot filter → launch ring → alert pulse)
- `js/demo.js`: the simulated live terminal (fictional tokens, labelled as simulated)
- `js/main.js`: scroll reveals, decoding headlines, Safety Score widget, alerts phone, pricing toggle, animated FAQ, live token-intel numbers
- `js/cursor.js`: the targeting cursor (shared with the checkout page)
- `checkout.html`, `js/checkout.js`, `css/checkout.css`: the checkout page
- `assets/`: logo and favicon

## Content notes

- The terminal, ticker and phone alerts use **fictional tokens** and are labelled as simulated on the page.
- The Safety Score widget uses the same weights as the app (`server/security/safetyScorer.ts`: 30/25/25/20/20).
- The stats show real product facts (3 chains, 4 modes, 5 checks, 15s rescans). There are no invented user numbers or testimonials. Add real ones once you have them.
- Keep the "not financial advice" disclaimer in the footer.
