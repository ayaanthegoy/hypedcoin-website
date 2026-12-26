// HypedCoin — targeting-reticle cursor (shared by the landing and checkout pages).
const html = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

export function initCursor() {
  if (!finePointer || reduceMotion) return;
  html.classList.add('has-cursor');
  const ret = $('.reticle');
  const dot = $('.ret-dot');
  const label = $('.rl', ret);
  let mx = -100, my = -100;
  const box = { x: -100, y: -100, w: 30, h: 30 };
  let lockEl = null;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    mx = e.clientX; my = e.clientY;
    if (box.x < -50) { box.x = mx - 15; box.y = my - 15; }
    dot.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;
    ret.classList.remove('is-hidden'); dot.classList.remove('is-hidden');
  }, { passive: true });
  html.addEventListener('pointerleave', () => { ret.classList.add('is-hidden'); dot.classList.add('is-hidden'); });
  window.addEventListener('pointerdown', () => ret.classList.add('is-down'));
  window.addEventListener('pointerup', () => ret.classList.remove('is-down'));
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest('[data-lock], a, button, summary, select, input, [role="switch"], [role="radio"]');
    lockEl = el && el.getBoundingClientRect().width < 640 ? el : null;
    ret.classList.toggle('is-locked', !!lockEl);
    ret.classList.toggle('is-buy', !!lockEl && lockEl.dataset.lock === 'buy');
    label.textContent = lockEl ? (lockEl.dataset.lockLabel || (lockEl.dataset.lock === 'buy' ? 'BUY' : 'LOCK')) : '';
  });
  (function loop() {
    let tx, ty, tw, th;
    if (lockEl && lockEl.isConnected) {
      const r = lockEl.getBoundingClientRect();
      tx = r.left - 6; ty = r.top - 6; tw = r.width + 12; th = r.height + 12;
    } else {
      tx = mx - 15; ty = my - 15; tw = 30; th = 30;
    }
    const k = lockEl ? 0.25 : 0.32;
    box.x += (tx - box.x) * k; box.y += (ty - box.y) * k;
    box.w += (tw - box.w) * k; box.h += (th - box.h) * k;
    ret.style.transform = `translate3d(${box.x}px, ${box.y}px, 0)`;
    ret.style.width = `${box.w}px`;
    ret.style.height = `${box.h}px`;
    requestAnimationFrame(loop);
  })();
}
