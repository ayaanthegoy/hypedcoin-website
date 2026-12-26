// HypedCoin — signal galaxy.
// One point cloud, five story beats (uMorph 0 → 4):
//   0 tweet vortex streaming into a core token   1 radar dish with safety-coloured blips
//   2 bot filter: red bots ejected from a clean sphere   3 launch ring + rocket trail   4 alert shockwaves
import * as THREE from 'three';

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(51015);
const gauss = () => {
  let u = 0, v = 0;
  while (u === 0) u = rnd();
  while (v === 0) v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
function randDir() {
  const z = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - z * z);
  return [r * Math.cos(a), r * Math.sin(a), z];
}

const vertexShader = /* glsl */ `
  uniform float uTime, uMorph, uPR, uSize, uOpacity, uAspect, uTanHalf, uMouseStrength;
  uniform vec2 uMouse;
  attribute vec3 aV;        // vortex: r0, theta0, y0 (r0 < 0 -> core)
  attribute vec3 aRadar;
  attribute vec3 aBotPos;
  attribute vec3 aRing;
  attribute vec3 aDir;
  attribute vec3 aJ;
  attribute vec3 aColor;
  attribute float aRandom, aScale, aRadarCol, aBot, aTrail;
  varying vec3 vColor;
  varying float vAlpha;

  const float PI = 3.14159265;
  const vec3 LIME = vec3(0.776, 1.0, 0.239);
  const vec3 CYAN = vec3(0.239, 0.94, 1.0);
  const vec3 GREEN = vec3(0.25, 0.95, 0.5);
  const vec3 AMBER = vec3(1.0, 0.72, 0.2);
  const vec3 RED = vec3(1.0, 0.24, 0.32);

  float stag(float x) { return smoothstep(0.0, 1.0, clamp(x * 1.7 - aRandom * 0.7, 0.0, 1.0)); }

  void main() {
    // 0: vortex — particles spiral inward forever
    vec3 v;
    if (aV.x < 0.0) {
      v = aDir * (0.2 + 0.04 * sin(uTime * 3.0 + aRandom * 20.0));
    } else {
      float r = 2.7 * fract(aV.x - uTime * 0.035 * (0.6 + aRandom));
      float th = aV.y + 1.9 / (r + 0.35) + uTime * 0.18;
      v = vec3(r * cos(th), aV.z * (0.03 + r * 0.11), r * sin(th));
    }
    // 2: bot filter — bots fly out and respawn
    float eb = fract(uTime * 0.12 + aRandom);
    vec3 bot = aBot > 0.5 ? aDir * (1.25 + eb * 3.0) : aBotPos;
    // 3: launch — rocket trail through the ring
    vec3 ring = aRing;
    if (aTrail > 0.5) {
      float hh = fract(uTime * 0.35 + aRandom * 7.0);
      float spread = 0.04 + (1.0 - hh) * 0.28;
      ring = vec3(aJ.x * spread, -2.1 + hh * 4.4, aJ.z * spread);
    }
    // 4: alert shockwaves
    float ep = fract(uTime * 0.2 + aRandom);
    vec3 pulse = aRandom < 0.08 ? aDir * 0.25 : aDir * (0.3 + ep * 2.8);

    float s1 = stag(clamp(uMorph, 0.0, 1.0));
    float s2 = stag(clamp(uMorph - 1.0, 0.0, 1.0));
    float s3 = stag(clamp(uMorph - 2.0, 0.0, 1.0));
    float s4 = stag(clamp(uMorph - 3.0, 0.0, 1.0));
    vec3 p = mix(mix(mix(mix(v, aRadar, s1), bot, s2), ring, s3), pulse, s4);
    float burst = sin(s1 * PI) + sin(s2 * PI) + sin(s3 * PI) + sin(s4 * PI);
    p += aDir * burst * (0.25 + aRandom * 0.5);
    p += 0.015 * vec3(sin(uTime * 0.7 + aRandom * 40.0), cos(uTime * 0.6 + aRandom * 30.0), sin(uTime * 0.5 + aRandom * 20.0));

    // radar sweep (vortex + radar)
    float ang = atan(p.z, p.x);
    float d = mod(uTime * 1.4 - ang, 6.28318);
    float sweep = exp(-d * 1.8) * (1.0 - s2);

    // colour per beat
    float wRadar = s1 * (1.0 - s2);
    float wBot = s2 * (1.0 - s3);
    float wRing = s3 * (1.0 - s4);
    vec3 col = aColor;
    vec3 blip = aRadarCol > 2.5 ? RED : (aRadarCol > 1.5 ? AMBER : GREEN);
    col = mix(col, aRadarCol > 0.5 ? blip : mix(CYAN, aColor, 0.35), wRadar);
    col = mix(col, aBot > 0.5 ? RED : LIME, wBot);
    col = mix(col, aTrail > 0.5 ? mix(LIME, vec3(1.0), 0.3) : CYAN, wRing);
    col = mix(col, mix(LIME, CYAN, aRandom), s4);
    col = mix(col, vec3(1.0), sweep * 0.55);

    float alpha = 1.0;
    alpha *= mix(1.0, 1.0 - eb, wBot * aBot);
    alpha *= mix(1.0, (aRandom < 0.08 ? 1.0 : 1.0 - ep), s4);
    alpha *= 1.0 + sweep * 1.6 + (aRadarCol > 0.5 ? wRadar * 1.2 : 0.0);
    if (aV.x < 0.0) alpha *= 1.0 + 1.5 * (1.0 - s1);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec4 clip = projectionMatrix * mv;
    vec2 dm = clip.xy / clip.w - uMouse;
    dm.x *= uAspect;
    float dist = length(dm);
    float f = smoothstep(0.3, 0.0, dist) * uMouseStrength;
    mv.xy += (dm / (dist + 1e-4)) * f * 0.16 * (-mv.z) * uTanHalf;

    gl_Position = projectionMatrix * mv;
    float big = (aRadarCol > 0.5 ? wRadar * 1.4 : 0.0);
    gl_PointSize = uSize * aScale * uPR * (1.0 / -mv.z) * (1.0 + f * 0.9 + big);
    vColor = mix(col, vec3(1.0), f * 0.5);
    vAlpha = uOpacity * (0.4 + 0.6 * aRandom) * alpha * (1.0 + f * 0.8);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float a = pow(smoothstep(0.5, 0.0, r), 1.6);
    gl_FragColor = vec4(vColor, a * vAlpha);
  }
`;

function buildGeometry(N) {
  const A = (k) => new Float32Array(N * k);
  const aV = A(3), aRadar = A(3), aBotPos = A(3), aRing = A(3), aDir = A(3), aJ = A(3), aColor = A(3);
  const aRandom = A(1), aScale = A(1), aRadarCol = A(1), aBot = A(1), aTrail = A(1);
  const palette = [[0.776, 1, 0.239], [0.776, 1, 0.239], [0.239, 0.94, 1], [0.239, 0.94, 1], [1, 0.239, 0.8]];

  // radar blips: 14 tokens with a safety colour each
  const blips = [];
  for (let k = 0; k < 14; k++) {
    const r = 0.45 + rnd() * 1.7, a = rnd() * Math.PI * 2;
    blips.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, col: k < 6 ? 1 : k < 10 ? 2 : 3 });
  }

  for (let i = 0; i < N; i++) {
    const i3 = i * 3;
    const dir = randDir();
    aDir.set(dir, i3);
    aJ.set([gauss(), gauss(), gauss()], i3);
    aColor.set(palette[Math.floor(rnd() * palette.length)], i3);
    aRandom[i] = rnd();
    aScale[i] = 0.5 + Math.pow(rnd(), 3) * 1.7;

    // 0 vortex: 3 arms + core
    if (rnd() < 0.06) aV.set([-1, 0, 0], i3);
    else aV.set([rnd(), Math.floor(rnd() * 3) * (Math.PI * 2 / 3) + gauss() * 0.35, gauss()], i3);

    // 1 radar dish
    const roll = rnd();
    let rp;
    if (roll < 0.55) {
      const R = (1 + Math.floor(rnd() * 6)) * 0.38, a = rnd() * Math.PI * 2;
      rp = [Math.cos(a) * R, gauss() * 0.01, Math.sin(a) * R];
    } else if (roll < 0.72) {
      const a = Math.floor(rnd() * 12) * Math.PI / 6, r = rnd() * 2.3;
      rp = [Math.cos(a) * r, 0, Math.sin(a) * r];
    } else if (roll < 0.84) {
      const b = blips[Math.floor(rnd() * blips.length)];
      rp = [b.x + gauss() * 0.05, 0.06 + Math.abs(gauss()) * 0.05, b.z + gauss() * 0.05];
      aRadarCol[i] = b.col;
    } else {
      const r = Math.sqrt(rnd()) * 2.3, a = rnd() * Math.PI * 2;
      rp = [Math.cos(a) * r, gauss() * 0.02, Math.sin(a) * r];
    }
    aRadar.set(rp, i3);

    // 2 bot filter: clean shell + 20% bots
    aBot[i] = rnd() < 0.2 ? 1 : 0;
    const shell = 1.05 + gauss() * 0.03 + (rnd() < 0.15 ? -rnd() * 0.6 : 0);
    aBotPos.set([dir[0] * shell, dir[1] * shell, dir[2] * shell], i3);

    // 3 launch ring: main ring + tick ring, 30% trail
    aTrail[i] = rnd() < 0.3 ? 1 : 0;
    const a = rnd() * Math.PI * 2;
    if (rnd() < 0.75) {
      const R = 1.7 + gauss() * 0.025;
      aRing.set([Math.cos(a) * R, Math.sin(a) * R, gauss() * 0.04], i3);
    } else {
      const tick = Math.floor(rnd() * 60) * Math.PI / 30;
      const R = 1.38 + rnd() * 0.12;
      aRing.set([Math.cos(tick) * R, Math.sin(tick) * R, 0], i3);
    }
  }

  const geo = new THREE.BufferGeometry();
  const set = (name, arr, k) => geo.setAttribute(name, new THREE.BufferAttribute(arr, k));
  set('position', aRadar, 3);
  set('aV', aV, 3); set('aRadar', aRadar, 3); set('aBotPos', aBotPos, 3); set('aRing', aRing, 3);
  set('aDir', aDir, 3); set('aJ', aJ, 3); set('aColor', aColor, 3);
  set('aRandom', aRandom, 1); set('aScale', aScale, 1); set('aRadarCol', aRadarCol, 1);
  set('aBot', aBot, 1); set('aTrail', aTrail, 1);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 5);
  return geo;
}

// tilt per beat (vortex, radar, bots, ring, pulse)
const TILT = [0.55, 0.95, 0.15, 0.0, 0.2];

export function initScene(canvas, { mobile = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 6.6);

  const N = mobile ? 5000 : 12000;
  const geo = buildGeometry(N);
  const uniforms = {
    uTime: { value: 0 }, uMorph: { value: 0 }, uPR: { value: 1 }, uSize: { value: mobile ? 15 : 16 },
    uOpacity: { value: 0 }, uAspect: { value: 1 }, uMouseStrength: { value: 0 },
    uTanHalf: { value: Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) },
    uMouse: { value: new THREE.Vector2(9, 9) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const group = new THREE.Group();
  group.add(new THREE.Points(geo, material));
  scene.add(group);

  const target = { morph: 0, x: 0, opacity: 1, scale: mobile ? 0.7 : 1 };
  const cur = { morph: 0, x: 0, opacity: 0, scale: target.scale, tilt: TILT[0] };
  const mouse = { x: 9, y: 9, tx: 9, ty: 9, active: 0, tActive: 0 };

  function resize() {
    const w = window.innerWidth, h = window.innerHeight, pr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    uniforms.uPR.value = pr;
    uniforms.uAspect.value = w / h;
  }
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.ty = -(e.clientY / window.innerHeight) * 2 + 1;
    mouse.tActive = 1;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse.tActive = 0; });

  const clock = new THREE.Clock();
  function tick() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const ease = (k) => 1 - Math.exp(-dt * k);
    cur.morph += (target.morph - cur.morph) * ease(1.4);
    cur.x += (target.x - cur.x) * ease(2.2);
    cur.opacity += (target.opacity - cur.opacity) * ease(2.5);
    cur.scale += (target.scale - cur.scale) * ease(2.5);
    const m = Math.max(0, Math.min(4, cur.morph));
    const k = Math.min(3, Math.floor(m));
    const tiltGoal = TILT[k] + (TILT[k + 1] - TILT[k]) * (m - k);
    cur.tilt += (tiltGoal - cur.tilt) * ease(3);
    if (mouse.x === 9) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
    mouse.x += (mouse.tx - mouse.x) * ease(6);
    mouse.y += (mouse.ty - mouse.y) * ease(6);
    mouse.active += (mouse.tActive - mouse.active) * ease(3);

    uniforms.uTime.value = t;
    uniforms.uMorph.value = cur.morph;
    uniforms.uOpacity.value = cur.opacity;
    uniforms.uMouse.value.set(mouse.x, mouse.y);
    uniforms.uMouseStrength.value = mouse.active;

    const px = mouse.tActive ? mouse.x : 0, py = mouse.tActive ? mouse.y : 0;
    group.position.x = cur.x;
    group.scale.setScalar(cur.scale);
    group.rotation.x = cur.tilt - py * 0.12;
    group.rotation.y = Math.sin(t * 0.1) * 0.35 + px * 0.25;
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  tick();
  return { set(next) { Object.assign(target, next); } };
}
