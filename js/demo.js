// HypedCoin — simulated live terminal (fictional tokens, clearly labelled on the page).
const NAMES = ['ZORBLE', 'QUIXEL', 'FLONKO', 'GLIMMR', 'VEXIO', 'BLORPT', 'SKRIBB', 'NUVOLA', 'PHAZR', 'TWONKY', 'MOOPLE',
  'KRAXI', 'YEEBO', 'GRONDO', 'ZYPPO', 'FIZZAL', 'WUBLO', 'PLINKR', 'DRAXEL', 'BOOPLA', 'SNORKL', 'QWOMP', 'LUMBRA', 'OXIDO'];
const CHAINS = ['SOL', 'SOL', 'SOL', 'BASE', 'BASE', 'ETH'];
const PLATFORMS = { SOL: ['pump.fun', 'letsbonk', 'Raydium'], BASE: ['Clanker', 'Uniswap'], ETH: ['Uniswap'] };
const SALE_TYPES = ['Presale', 'IDO', 'ICO', 'IEO'];
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const addr = () => Array.from({ length: 4 }, () => pick(B58)).join('') + '…' + Array.from({ length: 4 }, () => pick(B58)).join('');

const HEADS = {
  hype: ['Token', 'Hype score', 'Velocity', 'Safety', 'Signal'],
  launch: ['Token', 'Launch in', 'Where', 'Safety', 'Signal'],
  pump: ['Token', 'Bonding curve', 'Mcap', 'Safety', 'Signal'],
  sales: ['Token', 'Raised', 'Type', 'Ends in', 'Safety'],
};

let used = new Set();
function newToken() {
  let sym;
  do { sym = pick(NAMES); } while (used.has(sym) && used.size < NAMES.length - 2);
  used.add(sym);
  const chain = pick(CHAINS);
  const safety = Math.round(clamp(rand(15, 100) + (Math.random() < 0.5 ? 10 : -10), 5, 98));
  return {
    sym, chain, addr: addr(), safety,
    hype: rand(35, 92), vel: rand(0.6, 9), spark: Array.from({ length: 14 }, () => rand(0.5, 6)),
    t: Math.round(rand(40, 3600)), where: pick(PLATFORMS[chain]),
    curve: rand(20, 99), mcap: rand(8, 95),
    raised: rand(10, 98), type: pick(SALE_TYPES), ends: Math.round(rand(600, 3 * 86400)),
    caPosted: Math.random() < 0.4,
  };
}

const fmtT = (s) => {
  s = Math.max(0, Math.round(s));
  if (s >= 86400) return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`;
  if (s >= 3600) return `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m`;
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
const safetyCls = (s) => (s >= 80 ? 'good' : s >= 50 ? 'warn' : 'bad');
const spark = (pts) => {
  const max = Math.max(...pts), w = 64, h = 18;
  const d = pts.map((v, i) => `${(i / (pts.length - 1)) * w},${h - (v / max) * (h - 2) - 1}`).join(' ');
  return `<svg viewBox="0 0 ${w} ${h}" class="spark" aria-hidden="true"><polyline points="${d}"/></svg>`;
};
const bar = (v, cls = '') => `<span class="bar ${cls}"><i style="width:${clamp(v, 0, 100).toFixed(0)}%"></i></span>`;
const badge = (s) => `<span class="safe ${safetyCls(s)}">${s}</span>`;

function cells(r, mode) {
  const tok = `<span class="tok"><b>$${r.sym}</b><small>${r.chain} · ${r.addr}</small></span>`;
  const highHype = r.hype > 70 && r.vel > 3 && r.safety >= 50;
  if (mode === 'hype') {
    return [tok, `${bar(r.hype, 'lime')}<em>${r.hype.toFixed(0)}</em>`, `${spark(r.spark)}<em>${r.vel.toFixed(1)}/min</em>`, badge(r.safety),
      highHype ? '<span class="flag hot">HIGH HYPE</span>' : r.safety < 50 ? '<span class="flag risk">RISKY</span>' : '<span class="flag dim">watching</span>'];
  }
  if (mode === 'launch') {
    return [tok, `<em class="count">T-${fmtT(r.t)}</em>`, `<span class="dim">${r.where}</span>`, r.caPosted ? badge(r.safety) : '<span class="dim">CA pending</span>',
      r.caPosted ? '<span class="flag hot">CA POSTED</span>' : r.t < 600 ? '<span class="flag warnf">SOON</span>' : '<span class="flag dim">scheduled</span>'];
  }
  if (mode === 'pump') {
    return [tok, `${bar(r.curve, r.curve > 90 ? 'lime' : 'cyan')}<em>${r.curve.toFixed(0)}%</em>`, `<em>$${r.mcap.toFixed(1)}k</em>`, badge(r.safety),
      r.curve > 90 ? '<span class="flag hot">GRADUATING</span>' : '<span class="flag dim">bonding</span>'];
  }
  return [tok, `${bar(r.raised, 'mag')}<em>${r.raised.toFixed(0)}%</em>`, `<span class="dim">${r.type}</span>`, `<em class="count">${fmtT(r.ends)}</em>`, badge(r.safety)];
}

export function initDemo(root) {
  if (!root) return;
  const rowsEl = root.querySelector('.term-rows');
  const headEl = root.querySelector('.term-head');
  const tabs = [...root.querySelectorAll('[data-mode]')];
  const posts = root.querySelector('[data-stat="posts"]');
  const bots = root.querySelector('[data-stat="bots"]');
  const tracked = root.querySelector('[data-stat="tracked"]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const maxRows = () => (window.innerWidth < 640 ? 5 : 7);
  let mode = 'hype';
  let rows = Array.from({ length: maxRows() }, newToken);
  let nPosts = 18420, nBots = 3170, running = false;

  const renderHead = () => { headEl.innerHTML = HEADS[mode].map((h) => `<span>${h}</span>`).join(''); };
  const rowHTML = (r) => cells(r, mode).map((c) => `<span>${c}</span>`).join('');
  function renderAll() {
    renderHead();
    rowsEl.innerHTML = '';
    rows.forEach((r) => {
      const li = document.createElement('li');
      li.innerHTML = rowHTML(r);
      r.el = li;
      rowsEl.append(li);
    });
  }
  function update() {
    rows.forEach((r) => {
      r.hype = clamp(r.hype + rand(-4, 5), 10, 99);
      r.vel = clamp(r.vel + rand(-0.8, 1), 0.2, 14);
      r.spark = [...r.spark.slice(1), r.vel];
      r.t = r.t > 5 ? r.t - 1.2 : Math.round(rand(300, 3600));
      r.curve = clamp(r.curve + rand(-0.5, 1.6), 5, 100);
      r.mcap = clamp(r.mcap + rand(-1, 2), 3, 400);
      r.raised = clamp(r.raised + rand(0, 0.8), 0, 100);
      r.ends = Math.max(60, r.ends - 1.2);
      if (!r.caPosted && Math.random() < 0.03) r.caPosted = true;
      r.el.innerHTML = rowHTML(r);
    });
  }
  function addRow() {
    const r = newToken();
    rows.unshift(r);
    const li = document.createElement('li');
    li.className = 'is-new';
    li.innerHTML = rowHTML(r);
    r.el = li;
    rowsEl.prepend(li);
    while (rows.length > maxRows()) {
      const old = rows.pop();
      used.delete(old.sym);
      old.el.remove();
    }
  }
  function stats() {
    nPosts += Math.round(rand(3, 17));
    if (Math.random() < 0.6) nBots += Math.round(rand(0, 3));
    if (posts) posts.textContent = nPosts.toLocaleString('en-US');
    if (bots) bots.textContent = nBots.toLocaleString('en-US');
    if (tracked) tracked.textContent = String(rows.length * 37 + Math.round(rand(0, 9)));
  }

  tabs.forEach((t) => t.addEventListener('click', () => {
    mode = t.dataset.mode;
    tabs.forEach((x) => x.setAttribute('aria-selected', String(x === t)));
    root.dataset.view = mode;
    renderAll();
  }));

  renderAll();
  stats();
  if (reduce) return;
  let tUpd = 0, tAdd = 0, tStat = 0;
  new IntersectionObserver(([e]) => { running = e.isIntersecting; }, { threshold: 0.05 }).observe(root);
  setInterval(() => {
    if (!running || document.hidden) return;
    tUpd += 1; tAdd += 1; tStat += 1;
    if (tUpd >= 3) { update(); tUpd = 0; }
    if (tAdd >= 9) { addRow(); tAdd = 0; }
    stats();
  }, 400);
}
