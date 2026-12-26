// HypedCoin site settings — edit these before going live.
window.HC_CONFIG = {
  // Where "Start free" / "Launch app" go (your deployed dashboard).
  APP_URL: "http://localhost:5173",

  // Prices shown on the pricing cards (USD). Yearly = total billed per year.
  PRICES: {
    pro:   { monthly: 29, yearly: 279 },
    elite: { monthly: 79, yearly: 759 }
  },

  // Stripe Payment Links (dashboard.stripe.com → Payment Links). Leave empty until created.
  STRIPE_LINKS: {
    pro_monthly: "",
    pro_yearly: "",
    elite_monthly: "",
    elite_yearly: ""
  },

  CONTACT_EMAIL: "",
  TELEGRAM_URL: "",
  DISCORD_URL: "",
  X_URL: ""
};
