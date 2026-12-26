// HypedCoin — checkout page: plan + billing choice, account details, then Stripe.
import { initCursor } from './cursor.js';

const cfg = window.HC_CONFIG || {};
const P = cfg.PRICES || { pro: { monthly: 29, yearly: 279 }, elite: { monthly: 79, yearly: 759 } };
const L = cfg.STRIPE_LINKS || {};
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const money = (n) => `$${n.toFixed(2).replace(/\.00$/, '.00')}`;

initCursor();

const params = new URLSearchParams(location.search);
const state = {
  plan: params.get('plan') === 'elite' ? 'elite' : 'pro',
  billing: params.get('billing') === 'yearly' ? 'yearly' : 'monthly',
};

const form = $('#checkout');
const wallet = form.elements.wallet;
const email = form.elements.email;
const agree = form.elements.agree;
const err = $('.co-error');

/* ---------- plan + billing ---------- */
function animateTo(el, to) {
  if (reduceMotion) { el.textContent = money(to); return; }
  const from = parseFloat(el.textContent.replace(/[^0-9.]/g, '')) || 0;
  const t0 = performance.now();
  const step = (now) => {
    const p = Math.min((now - t0) / 450, 1);
    el.textContent = money(from + (to - from) * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function render() {
  $$('.co-plan').forEach((card) => {
    const on = card.dataset.plan === state.plan;
    card.classList.toggle('is-on', on);
    $('input', card).checked = on;
  });
  ['pro', 'elite'].forEach((p) => {
    const per = state.billing === 'yearly' ? P[p].yearly / 12 : P[p].monthly;
    $(`[data-price="${p}"]`).textContent = `$${Math.round(per)}`;
  });
  $$('button[data-billing]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.billing === state.billing)));
  $('.billing').dataset.billing = state.billing;
  const save = Math.round(100 * (1 - P.pro.yearly / (P.pro.monthly * 12)));
  $$('.save-pill').forEach((s) => { s.textContent = `save ${save}%`; });

  const name = state.plan === 'elite' ? 'Elite' : 'Pro';
  const yearly = state.billing === 'yearly';
  const full = yearly ? P[state.plan].monthly * 12 : P[state.plan].monthly;
  const total = yearly ? P[state.plan].yearly : P[state.plan].monthly;
  $('[data-sum="name"]').textContent = `HypedCoin ${name} · ${yearly ? 'Yearly' : 'Monthly'}`;
  animateTo($('[data-sum="base"]'), full);
  $('[data-sum="disc-row"]').hidden = !yearly;
  $('[data-sum="disc"]').textContent = `−${money(full - total)}`;
  animateTo($('[data-sum="total"]'), total);
  const renew = new Date();
  yearly ? renew.setFullYear(renew.getFullYear() + 1) : renew.setMonth(renew.getMonth() + 1);
  $('[data-sum="renew"]').textContent = `Renews ${yearly ? 'yearly' : 'monthly'} on ${renew.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}. Cancel anytime.`;
  $('[data-done-plan]').textContent = name;
  history.replaceState(null, '', `?plan=${state.plan}&billing=${state.billing}`);
}

$$('.co-plan').forEach((card) => card.addEventListener('click', () => { state.plan = card.dataset.plan; render(); }));
$$('button[data-billing]').forEach((b) => b.addEventListener('click', () => { state.billing = b.dataset.billing; render(); }));

/* ---------- validation + steps ---------- */
const SOL = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const EVM = /^0x[0-9a-fA-F]{40}$/;
const walletOk = () => SOL.test(wallet.value.trim()) || EVM.test(wallet.value.trim());
const emailOk = () => email.checkValidity() && email.value.trim().length > 3;

function steps() {
  const account = walletOk() && emailOk();
  $('[data-step="account"]').classList.toggle('on', walletOk() || emailOk());
  $('[data-step="account"]').classList.toggle('done', account);
  $('[data-step="plan"]').classList.add('done');
  $('[data-step="pay"]').classList.toggle('on', account && agree.checked);
}
function mark(input, ok, hint, msg) {
  input.closest('.co-field').classList.toggle('bad', !ok);
  const h = $(`[data-hint="${hint}"]`);
  if (!h.dataset.orig) h.dataset.orig = h.textContent;
  h.textContent = ok ? h.dataset.orig : msg;
}
wallet.addEventListener('input', () => { wallet.closest('.co-field').classList.remove('bad'); steps(); });
email.addEventListener('input', () => { email.closest('.co-field').classList.remove('bad'); steps(); });
agree.addEventListener('change', steps);
wallet.addEventListener('blur', () => wallet.value && mark(wallet, walletOk(), 'wallet', 'That doesn\'t look like a Solana, Base or Ethereum address.'));
email.addEventListener('blur', () => email.value && mark(email, emailOk(), 'email', 'Please enter a valid email.'));

form.addEventListener('submit', (e) => {
  e.preventDefault();
  err.textContent = '';
  const wOk = walletOk();
  const eOk = emailOk();
  mark(wallet, wOk, 'wallet', 'Enter the wallet address you log in with.');
  mark(email, eOk, 'email', 'Please enter a valid email.');
  if (!wOk || !eOk) { (wOk ? email : wallet).focus(); return; }
  if (!agree.checked) { err.textContent = 'Please tick the box to confirm you understand.'; agree.focus(); return; }

  const link = L[`${state.plan}_${state.billing}`];
  const btn = $('.co-pay');
  btn.classList.add('is-loading');
  $('span', btn).textContent = 'Opening secure payment…';
  setTimeout(() => {
    if (link) {
      // Stripe Payment Links accept these: the wallet shows on the payment so you know which account to upgrade.
      const url = new URL(link);
      url.searchParams.set('client_reference_id', wallet.value.trim());
      url.searchParams.set('prefilled_email', email.value.trim());
      location.href = url.toString();
      return;
    }
    btn.classList.remove('is-loading');
    $('span', btn).textContent = 'Continue to secure payment';
    form.hidden = true;
    $('.co-steps').hidden = true;
    const done = $('#co-done');
    if (cfg.CONTACT_EMAIL) {
      $('[data-contact-line]').hidden = false;
      const a = $('[data-contact]');
      a.href = `mailto:${cfg.CONTACT_EMAIL}?subject=${encodeURIComponent(`HypedCoin ${state.plan} early access`)}&body=${encodeURIComponent(`Wallet: ${wallet.value.trim()}\nPlan: ${state.plan} (${state.billing})`)}`;
      a.textContent = cfg.CONTACT_EMAIL;
    }
    done.hidden = false;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }, link ? 350 : 700);
});

render();
steps();
