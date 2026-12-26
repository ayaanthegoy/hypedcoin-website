// HypedCoin — page interactions.
import { initDemo } from './demo.js';
import { initCursor } from './cursor.js';

const html = document.documentElement;
const cfg = window.HC_CONFIG || {};
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const isNarrow = () => window.innerWidth < 860;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- Config-driven links ---------- */
$$('[data-app-link]').forEach((a) => { a.href = cfg.APP_URL || '#pricing'; });
[['TELEGRAM_URL', 'telegram'], ['DISCORD_URL', 'discord'], ['X_URL', 'x']].forEach(([k, name]) => {
  $$(`[data-social="${name}"]`).forEach((a) => {
    if (cfg[k]) a.href = cfg[k];
    else a.remove();
  });
});
if (cfg.CONTACT_EMAIL) $$('[data-contact]').forEach((a) => { a.href = `mailto:${cfg.CONTACT_EMAIL}`; a.textContent = cfg.CONTACT_EMAIL; });
else $$('[data-contact]').forEach((a) => a.closest('li')?.remove());

/* ---------- Smooth scroll ---------- */
let lenis = null;
if (!reduceMotion && window.Lenis) {
  lenis = new window.Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4) });
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  } else {
    const loop = (t) => { lenis.raf(t); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
}
$$('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id === '#') return;
    const target = id === '#top' ? document.body : $(id);
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(id === '#top' ? 0 : target, { offset: -70 });
    else (id === '#top' ? window.scrollTo({ top: 0 }) : target.scrollIntoView());
  });
});

/* ---------- 3D world ---------- */
let world = null;
let currentSceneEl = null;
function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch { return false; }
}
function applyScene(el) {
  if (!el) return;
  currentSceneEl = el;
  if (!world) return;
  const side = el.dataset.side || 'center';
  const narrow = isNarrow();
  let opacity = parseFloat(el.dataset.dim || '1');
  if (narrow) opacity = Math.min(opacity, 0.5);
  world.set({
    morph: parseFloat(el.dataset.scene || '0'),
    x: narrow ? 0 : side === 'right' ? 1.8 : side === 'left' ? -1.8 : 0,
    opacity,
    scale: (narrow ? 0.7 : 1) * (side === 'center' ? 1.12 : 1),
  });
}
if (reduceMotion || !hasWebGL()) {
  html.classList.add('no-webgl');
} else {
  import('./scene.js')
    .then(({ initScene }) => {
      world = initScene($('#world'), { mobile: isNarrow() });
      applyScene(currentSceneEl || $('[data-scene]'));
    })
    .catch((err) => { console.warn('3D scene unavailable:', err); html.classList.add('no-webgl'); });
}
const sceneIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) applyScene(e.target); });
}, { rootMargin: '-50% 0px -50% 0px' });
$$('[data-scene]').forEach((el) => sceneIO.observe(el));
window.addEventListener('resize', () => applyScene(currentSceneEl));

/* ---------- Scramble / decode headlines ---------- */
const GLYPHS = '!<>-_/[]{}=+*^?#01$%&ABCDEFX';
function scramble(el) {
  const nodes = [];
  const walk = (n) => n.childNodes.forEach((c) => {
    if (c.nodeType === 3 && c.textContent.trim()) nodes.push({ node: c, text: c.textContent });
    else if (c.nodeType === 1) walk(c);
  });
  walk(el);
  const total = nodes.reduce((s, n) => s + n.text.length, 0);
  const dur = Math.min(1500, 600 + total * 14);
  let idx = 0;
  nodes.forEach((n) => {
    n.at = [...n.text].map(() => ((idx++) / total) * dur * 0.6 + Math.random() * dur * 0.4);
  });
  const t0 = performance.now();
  let lastGlyph = 0;
  const frame = (now) => {
    const el2 = now - t0;
    const swap = now - lastGlyph > 45;
    if (swap) lastGlyph = now;
    let done = true;
    nodes.forEach((n) => {
      if (!swap && el2 < dur) return;
      let s = '';
      for (let i = 0; i < n.text.length; i++) {
        const ch = n.text[i];
        if (ch === ' ' || ch === '\n' || el2 >= n.at[i]) s += ch;
        else { s += GLYPHS[(Math.random() * GLYPHS.length) | 0]; done = false; }
      }
      n.node.textContent = s;
    });
    if (!done && el2 < dur + 100) requestAnimationFrame(frame);
    else nodes.forEach((n) => { n.node.textContent = n.text; });
  };
  requestAnimationFrame(frame);
}

/* ---------- Reveals ---------- */
$$('[data-reveal-group]').forEach((g) => [...g.children].forEach((c, i) => c.style.setProperty('--d', `${i * 80}ms`)));
const revealIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target;
    el.classList.add('is-in');
    if (el.hasAttribute('data-scramble') && !reduceMotion) scramble(el);
    revealIO.unobserve(el);
  });
}, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
$$('[data-reveal], [data-scramble], [data-reveal-group] > *').forEach((el) => revealIO.observe(el));
html.classList.add('reveal-ready');

/* ---------- Scroll-linked bits ---------- */
const nav = $('#nav');
const progress = $('.progress i');
const onScroll = () => {
  nav.classList.toggle('is-scrolled', window.scrollY > 24);
  const max = document.documentElement.scrollHeight - window.innerHeight;
  if (progress) progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();
if (!reduceMotion && window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.to('.hero-inner', { yPercent: -12, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 10%', scrub: true } });
  gsap.fromTo('.mega', { yPercent: 35 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
}

/* ---------- Targeting-reticle cursor ---------- */
initCursor();

/* ---------- Magnetic buttons + card spotlight ---------- */
if (finePointer && !reduceMotion) {
  $$('[data-magnetic]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}
$$('.spot').forEach((card) => {
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
});

/* ---------- Pipeline (sticky steps) ---------- */
(function pipeline() {
  const steps = $$('.step');
  const num = $('.pipe-num');
  const dots = $$('.pipe-dots i');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const idx = +e.target.dataset.step;
      steps.forEach((s, i) => s.classList.toggle('is-active', i === idx));
      dots.forEach((d, i) => d.classList.toggle('on', i <= idx));
      if (num) num.textContent = String(idx + 1).padStart(2, '0');
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach((s) => io.observe(s));
  steps[0]?.classList.add('is-active');
  dots[0]?.classList.add('on');
})();

/* ---------- Counters ---------- */
const counterIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    counterIO.unobserve(e.target);
    const el = e.target, end = +el.dataset.count;
    if (reduceMotion) { el.textContent = end; return; }
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min((now - t0) / 1400, 1);
      el.textContent = Math.round(end * (1 - Math.pow(2, -10 * p)) * (p === 1 ? 1 : 1));
      if (p < 1) requestAnimationFrame(step); else el.textContent = end;
    };
    requestAnimationFrame(step);
  });
}, { threshold: 0.6 });
$$('[data-count]').forEach((el) => counterIO.observe(el));

/* ---------- Safety Score widget (weights mirror the app's safetyScorer) ---------- */
(function safety() {
  const root = $('#safety-widget');
  if (!root) return;
  const F = [
    { pts: 30, ok: 'OK: LP tokens are burned or locked. Liquidity cannot be pulled by the team.', bad: 'WARNING: Liquidity is NOT locked. The deployer can pull the pool at any time, which is the classic rug pull.' },
    { pts: 25, ok: 'OK: Mint authority is renounced. Supply is fixed and cannot be inflated.', bad: 'WARNING: Mint authority is not renounced. The developer can mint unlimited new supply and dump it on holders.' },
    { pts: 25, ok: 'OK: Top 10 wallets hold 20% of supply or less. Distribution looks healthy.', bad: 'WARNING: Top 10 wallets control most of the supply. A strong sign of insider bags ready to dump.' },
    { pts: 20, ok: 'OK: The project X account has been active for more than 30 days.', bad: 'WARNING: The project account is brand new. Typical of pump-and-dump launches.' },
    { pts: 20, ok: 'OK: No honeypot or sell blocks found. Taxes are 5% or less.', bad: 'WARNING: HONEYPOT. You can buy this token but the contract blocks selling.' },
  ];
  const MAX = F.reduce((s, f) => s + f.pts, 0);
  const switches = $$('[role="switch"]', root);
  const val = $('.gauge-val', root);
  const arc = $('.gauge-arc', root);
  const verdict = $('.verdict', root);
  const list = $('.reasons', root);
  const C = 2 * Math.PI * 80;
  arc.style.strokeDasharray = `${C}`;
  let shown = 0, raf = 0;

  const typeLine = (li, text) => {
    if (reduceMotion) { li.textContent = text; return; }
    let i = 0;
    const tick = () => { li.textContent = text.slice(0, i += 3); if (i < text.length) requestAnimationFrame(tick); };
    tick();
  };
  function render(changed = -1) {
    const on = switches.map((s) => s.getAttribute('aria-checked') === 'true');
    const score = Math.round((100 * F.reduce((s, f, i) => s + (on[i] ? f.pts : 0), 0)) / MAX);
    const cls = score >= 80 ? 'good' : score >= 50 ? 'warn' : 'bad';
    root.dataset.level = cls;
    verdict.textContent = cls === 'good' ? 'LOW RISK' : cls === 'warn' ? 'CAUTION' : 'HIGH RISK';
    cancelAnimationFrame(raf);
    const from = shown, t0 = performance.now();
    const step = (now) => {
      const p = Math.min((now - t0) / 700, 1);
      shown = from + (score - from) * (1 - Math.pow(1 - p, 3));
      val.textContent = Math.round(shown);
      arc.style.strokeDashoffset = C * (1 - shown / 100);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    list.innerHTML = '';
    F.forEach((f, i) => {
      const li = document.createElement('li');
      li.className = on[i] ? 'ok' : 'bad';
      list.append(li);
      if (i === changed) typeLine(li, on[i] ? f.ok : f.bad);
      else li.textContent = on[i] ? f.ok : f.bad;
    });
  }
  switches.forEach((s, i) => s.addEventListener('click', () => {
    s.setAttribute('aria-checked', String(s.getAttribute('aria-checked') !== 'true'));
    render(i);
  }));
  render();
})();

/* ---------- Alerts phone ---------- */
(function alerts() {
  const phone = $('#phone');
  if (!phone) return;
  const feed = $('.notifs', phone);
  const ALERTS = [
    { tag: 'launchSoon', icon: '🚀', title: 'Launching in 10 min', body: '$ZORBLE · fair launch on pump.fun · Solana' },
    { tag: 'caPosted', icon: '📍', title: 'Contract posted', body: '$QUIXEL · Safety 84 · LP burned, mint renounced' },
    { tag: 'graduating', icon: '🎓', title: 'About to graduate', body: '$FLONKO · bonding curve 96% → PumpSwap' },
    { tag: 'saleEnding', icon: '⏳', title: 'Presale ends in 1h', body: '$VEXIO · 87% raised · Base' },
    { tag: 'turnedRisky', icon: '⚠️', title: 'Turned risky', body: '$GLIMMR · LP unlocked · Safety 31' },
  ];
  $$('[data-app]', phone.parentElement).forEach((b) => b.addEventListener('click', () => {
    phone.dataset.app = b.dataset.app;
    $$('[data-app]', phone.parentElement).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $('.app-name', phone).textContent = b.dataset.app === 'discord' ? 'HypedCoin Alerts · #alerts' : 'HypedCoin Alerts Bot';
  }));
  let i = 0, timer = 0;
  const push = () => {
    const a = ALERTS[i++ % ALERTS.length];
    const el = document.createElement('div');
    el.className = `notif ${a.tag === 'turnedRisky' ? 'risky' : ''}`;
    el.innerHTML = `<span class="ni">${a.icon}</span><div><b>${a.title}</b><p>${a.body}</p></div><time>now</time>`;
    feed.prepend(el);
    [...feed.children].slice(4).forEach((x) => x.remove());
  };
  if (reduceMotion) { ALERTS.slice(0, 4).forEach(push); return; }
  new IntersectionObserver(([e]) => {
    clearInterval(timer);
    if (e.isIntersecting) { push(); timer = setInterval(push, 1700); }
  }, { threshold: 0.3 }).observe(phone);
})();

/* ---------- Pricing ---------- */
(function pricing() {
  const P = cfg.PRICES || { pro: { monthly: 29, yearly: 279 }, elite: { monthly: 79, yearly: 759 } };
  const toggles = $$('button[data-billing]');
  let billing = 'monthly';
  const animate = (el, to) => {
    const from = parseFloat(el.textContent) || 0, t0 = performance.now();
    const step = (now) => {
      const p = Math.min((now - t0) / 500, 1);
      el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  function render() {
    ['pro', 'elite'].forEach((plan) => {
      const perMonth = billing === 'yearly' ? P[plan].yearly / 12 : P[plan].monthly;
      const el = $(`[data-price="${plan}"]`);
      if (el) reduceMotion ? (el.textContent = Math.round(perMonth)) : animate(el, Math.round(perMonth));
      const note = $(`[data-note="${plan}"]`);
      if (note) note.textContent = billing === 'yearly' ? `billed $${P[plan].yearly} per year` : 'billed monthly, cancel anytime';
      $$(`[data-buy="${plan}"]`).forEach((btn) => { btn.href = `checkout.html?plan=${plan}&billing=${billing}`; });
    });
    const save = Math.round(100 * (1 - P.pro.yearly / (P.pro.monthly * 12)));
    $$('.save-pill').forEach((s) => { s.textContent = `save ${save}%`; });
  }
  toggles.forEach((t) => t.addEventListener('click', () => {
    billing = t.dataset.billing;
    toggles.forEach((x) => x.setAttribute('aria-pressed', String(x === t)));
    $('.billing').dataset.billing = billing;
    render();
  }));
  render();
})();

/* ---------- FAQ: animated open / close ---------- */
$$('.faq-list details').forEach((d) => {
  const summary = $('summary', d);
  const body = $('p', d);
  let anim = null;
  summary.addEventListener('click', (e) => {
    if (reduceMotion) return;
    e.preventDefault();
    anim?.cancel();
    const opening = !d.open;
    const start = d.offsetHeight;
    if (opening) d.open = true;
    const end = opening ? summary.offsetHeight + body.offsetHeight : summary.offsetHeight;
    d.classList.toggle('is-opening', opening);
    anim = d.animate({ height: [`${start}px`, `${end}px`] }, { duration: opening ? 520 : 380, easing: 'cubic-bezier(.16,1,.3,1)' });
    if (opening) body.animate([{ opacity: 0, transform: 'translateY(-8px)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' });
    else body.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: 260, fill: 'forwards' });
    anim.onfinish = () => {
      if (!opening) d.open = false;
      d.classList.remove('is-opening');
      anim = null;
    };
    // Only one answer open at a time.
    if (opening) $$('.faq-list details[open]').forEach((o) => o !== d && $('summary', o).click());
  });
});

/* ---------- Token intel: live-ticking example numbers ---------- */
(function intel() {
  const cells = $$('[data-live]');
  if (!cells.length || reduceMotion) return;
  const state = cells.map((el) => {
    const [base, dec, pre, suf] = el.dataset.live.split(':');
    return { el, base: +base, v: +base, dec: +dec, pre, suf };
  });
  let on = false;
  new IntersectionObserver(([e]) => { on = e.isIntersecting; }, { threshold: 0.2 }).observe($('.intel-card'));
  setInterval(() => {
    if (!on || document.hidden) return;
    state.forEach((c) => {
      if (Math.random() < 0.55) return;
      c.v = Math.max(0, c.v + c.base * (Math.random() - 0.45) * 0.03);
      c.el.textContent = `${c.pre}${c.v.toFixed(c.dec)}${c.suf}`;
      c.el.classList.remove('tick');
      void c.el.offsetWidth;
      c.el.classList.add('tick');
    });
  }, 1600);
})();

/* ---------- Marquees ---------- */
$$('.marquee-track').forEach((track) => {
  [...track.children].forEach((c) => {
    const clone = c.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.append(clone);
  });
});

/* ---------- Live terminal ---------- */
initDemo($('#term'));

$('#year').textContent = new Date().getFullYear();
