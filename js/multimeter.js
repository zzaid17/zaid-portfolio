// Interactive 3D multimeter beside the contact form (below it on smaller screens).
// Drag to spin it, click the dial to change modes, and hold a probe to touch the probe tips
// together (it beeps in continuity mode). Keyboard: arrows rotate, Enter turns the dial, hold
// Space to touch the probes. Three.js is loaded only once the multimeter scrolls into view.

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js';

const container = document.getElementById('multimeter');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Dial positions, clockwise; angle is in degrees from straight up
const MODES = [
  { name: 'Off', label: 'OFF', angle: -90 },
  { name: 'AC voltage', label: 'V~', angle: -45 },
  { name: 'DC voltage', label: 'V⎓', angle: 0 },
  { name: 'Resistance', label: 'Ω', angle: 45 },
  { name: 'Continuity', label: '•)))', angle: 90 },
  { name: 'DC current', label: 'A', angle: 135 },
];
const START_MODE = 2;

let started = false;
let visible = false;
let api = null; // Set once the scene is built: { resume, pause }

if (container) {
  // Touch screens: "tap" instead of "click", and spinning only works sideways (up and down scrolls the page)
  const hint = container.querySelector('.mm-hint');
  if (hint && window.matchMedia('(hover: none) and (max-width: 1199px)').matches) {
    hint.textContent = 'Swipe sideways to spin · Tap the dial · Hold a probe';
  }

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !started) start();
    else if (api) visible ? api.resume() : api.pause();
  });
  io.observe(container);
}

async function start() {
  started = true;
  let THREE;
  try {
    THREE = await import(THREE_URL);
  } catch {
    removeMeter(); // No 3D (offline, blocked CDN): the form stands on its own
    return;
  }
  try {
    api = build(THREE);
    if (visible) api.resume();
  } catch {
    removeMeter(); // No WebGL
  }
}

function removeMeter() {
  container.remove();
  document.querySelector('.mm-mention')?.remove();
}

function build(THREE) {
  const canvas = container.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 10.6);

  scene.add(new THREE.HemisphereLight(0xdde8f5, 0x0a1424, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 5, 7);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x6fa8dc, 1.4);
  rim.position.set(-5, 2, -6);
  scene.add(rim);

  // pivot spins; meter is offset so the spin happens around the middle of meter + probes
  const pivot = new THREE.Group();
  scene.add(pivot);
  const meter = new THREE.Group();
  meter.position.y = 0.5;
  pivot.add(meter);

  const mat = (color, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...extra });

  // ---- Body: a rubber holster with a dark front panel ----
  const roundedRect = (w, h, r) => {
    const s = new THREE.Shape();
    const x = -w / 2,
      y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  };

  const bodyGeo = new THREE.ExtrudeGeometry(roundedRect(2.3, 3.8, 0.4), {
    depth: 0.45,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.09,
    bevelSegments: 5,
    curveSegments: 16,
  });
  bodyGeo.center();
  meter.add(new THREE.Mesh(bodyGeo, mat(0x1d4170, { roughness: 0.85 })));
  const FRONT = 0.315; // z of the holster's front surface

  // Front panel, textured with the labels around the dial, the jack labels and the model name
  const PANEL_W = 1.9,
    PANEL_H = 3.35;
  const panelCanvas = document.createElement('canvas');
  panelCanvas.width = 512;
  panelCanvas.height = Math.round((512 * PANEL_H) / PANEL_W);
  const DIAL_Y = -0.35,
    LCD_Y = 0.85,
    JACK_Y = -1.3;
  drawPanel(panelCanvas, { PANEL_W, PANEL_H, DIAL_Y, LCD_Y, JACK_Y });
  const panelTex = new THREE.CanvasTexture(panelCanvas);
  panelTex.colorSpace = THREE.SRGBColorSpace;
  panelTex.anisotropy = 4;
  const panelGeo = new THREE.ShapeGeometry(roundedRect(PANEL_W, PANEL_H, 0.25), 16);
  const uv = panelGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / PANEL_W + 0.5, uv.getY(i) / PANEL_H + 0.5);
  }
  const panel = new THREE.Mesh(panelGeo, mat(0xffffff, { map: panelTex, roughness: 0.7 }));
  panel.position.z = FRONT + 0.005;
  meter.add(panel);

  // Display: an unlit plane so it reads as backlit
  const lcdCanvas = document.createElement('canvas');
  lcdCanvas.width = 512;
  lcdCanvas.height = 250;
  const lcdTex = new THREE.CanvasTexture(lcdCanvas);
  lcdTex.colorSpace = THREE.SRGBColorSpace;
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.76), new THREE.MeshBasicMaterial({ map: lcdTex }));
  lcd.position.set(0, LCD_Y, FRONT + 0.012);
  meter.add(lcd);

  // Dial: a knob with a raised bar and a white pointer line
  const dial = new THREE.Group();
  dial.position.set(0, DIAL_Y, FRONT + 0.01);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.14, 48), mat(0x18222f, { roughness: 0.5 }));
  knob.rotation.x = Math.PI / 2;
  knob.position.z = 0.07;
  dial.add(knob);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.8, 0.12), mat(0x243246, { roughness: 0.45 }));
  bar.position.z = 0.17;
  dial.add(bar);
  const pointer = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.24, 0.02),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  pointer.position.set(0, 0.25, 0.235);
  dial.add(pointer);
  meter.add(dial);

  // Input jacks: A, COM, VΩ
  const jacks = {};
  [
    ['A', -0.55, 0x6fa8dc],
    ['COM', 0, 0x2a2a2a],
    ['V', 0.55, 0xd64545],
  ].forEach(([id, x, ring]) => {
    const jack = new THREE.Group();
    jack.position.set(x, JACK_Y, FRONT);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 32), mat(ring, { roughness: 0.4 }));
    collar.rotation.x = Math.PI / 2;
    collar.position.z = 0.04;
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 24), mat(0x050505));
    hole.rotation.x = Math.PI / 2;
    hole.position.z = 0.085;
    jack.add(collar, hole);
    meter.add(jack);
    jacks[id] = new THREE.Vector3(x, JACK_Y, FRONT + 0.09);
  });

  // Back: a kickstand and a small label
  const stand = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, 0.06), mat(0x16345a, { roughness: 0.8 }));
  stand.position.set(0, 0.1, -FRONT - 0.03);
  meter.add(stand);
  const backCanvas = document.createElement('canvas');
  backCanvas.width = 256;
  backCanvas.height = 128;
  drawBackLabel(backCanvas);
  const backTex = new THREE.CanvasTexture(backCanvas);
  backTex.colorSpace = THREE.SRGBColorSpace;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.42), mat(0xffffff, { map: backTex }));
  back.position.set(0, -1.35, -FRONT - 0.005);
  back.rotation.y = Math.PI;
  meter.add(back);

  // ---- Probes: black (COM) on the left, red (VΩ) on the right, tips facing each other ----
  const PROBE_Y = -2.45,
    PROBE_Z = 0.45,
    GAP = 0.3;
  const metal = mat(0xc9d2dc, { metalness: 0.9, roughness: 0.3 });
  const makeProbe = (color) => {
    const g = new THREE.Group(); // Tip at the origin, pointing along +x
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.08, 16), metal);
    tip.rotation.z = -Math.PI / 2;
    tip.position.x = -0.04;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 16), metal);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.x = -0.25;
    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 32), mat(color, { roughness: 0.5 }));
    guard.rotation.z = Math.PI / 2;
    guard.position.x = -0.44;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 1.0, 32), mat(color, { roughness: 0.5 }));
    handle.rotation.z = Math.PI / 2;
    handle.position.x = -0.96;
    g.add(tip, shaft, guard, handle);
    g.userData.backEnd = new THREE.Vector3(-1.46, 0, 0);
    return g;
  };
  const blackProbe = makeProbe(0x3a414c);
  const redProbe = makeProbe(0xd64545);
  redProbe.rotation.y = Math.PI; // Mirror: points along -x
  meter.add(blackProbe, redProbe);

  const cableMat = { black: mat(0x2c3138, { roughness: 0.7 }), red: mat(0xb83b3b, { roughness: 0.7 }) };
  let blackCable = null,
    redCable = null;

  const cableCurve = (from, to, side) =>
    new THREE.CatmullRomCurve3([
      from,
      new THREE.Vector3(from.x, from.y - 0.25, from.z + 0.35),
      new THREE.Vector3(to.x * 0.55 + side * 0.15, PROBE_Y - 0.55, PROBE_Z + 0.25),
      new THREE.Vector3(to.x - side * 0.25, to.y - 0.12, to.z),
      to,
    ]);

  function placeProbes(t) {
    // t = 0: tips apart, t = 1: tips touching
    const half = (GAP / 2) * (1 - t) + 0.004;
    blackProbe.position.set(-half, PROBE_Y, PROBE_Z);
    redProbe.position.set(half, PROBE_Y, PROBE_Z);
    // Tilt the handles down a little as the tips meet, so it looks like they're pressed together
    blackProbe.rotation.z = -0.06 - t * 0.08;
    redProbe.rotation.z = 0.06 + t * 0.08;
    blackProbe.updateMatrix();
    redProbe.updateMatrix();

    const blackEnd = blackProbe.userData.backEnd.clone().applyMatrix4(blackProbe.matrix);
    const redEnd = redProbe.userData.backEnd.clone().applyMatrix4(redProbe.matrix);
    if (blackCable) {
      meter.remove(blackCable);
      blackCable.geometry.dispose();
    }
    if (redCable) {
      meter.remove(redCable);
      redCable.geometry.dispose();
    }
    blackCable = new THREE.Mesh(
      new THREE.TubeGeometry(cableCurve(jacks.COM, blackEnd, -1), 48, 0.035, 8),
      cableMat.black,
    );
    redCable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve(jacks.V, redEnd, 1), 48, 0.035, 8), cableMat.red);
    meter.add(blackCable, redCable);
  }

  // ---- State ----
  let mode = START_MODE;
  let dialAngle = (-MODES[mode].angle * Math.PI) / 180;
  let touch = 0; // Probe tips: 0 apart, 1 touching (animated)
  let touching = false; // Whether the user is holding them together
  let lastProbeT = -1;
  let yaw = -0.35,
    pitch = 0.12;
  let vYaw = 0,
    vPitch = 0;
  let interacted = false;
  let reading = { text: '', unit: '', flags: [] };
  let lastSample = 0;

  // ---- Display ----
  function sample(now) {
    const m = MODES[mode].name;
    const rnd = (a, b) => a + Math.random() * (b - a);
    if (m === 'Off') reading = null;
    else if (m === 'DC voltage')
      reading = { text: Math.random() < 0.15 ? '0.01' : '0.00', unit: 'V', flags: ['DC', 'AUTO'] };
    else if (m === 'AC voltage') reading = { text: rnd(0.3, 1.4).toFixed(1), unit: 'mV', flags: ['AC', 'AUTO'] };
    else if (m === 'Resistance')
      reading = touching
        ? { text: rnd(0.1, 0.3).toFixed(1), unit: 'Ω', flags: ['AUTO'] }
        : { text: 'O.L', unit: 'MΩ', flags: ['AUTO'] };
    else if (m === 'Continuity')
      reading = touching
        ? { text: rnd(0.0, 0.2).toFixed(1), unit: 'Ω', flags: ['BEEP'] }
        : { text: 'O.L', unit: 'Ω', flags: ['BEEP'] };
    else if (m === 'DC current') reading = { text: '0.000', unit: 'A', flags: ['DC'] };
    drawLCD(lcdCanvas, reading, touching && m === 'Continuity');
    lcdTex.needsUpdate = true;
    lastSample = now;
  }

  // ---- Continuity beep ----
  let audio = null,
    osc = null;
  function setBeep(on) {
    if (on && !osc) {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const gain = audio.createGain();
      gain.gain.value = 0.035;
      gain.connect(audio.destination);
      osc = audio.createOscillator();
      osc.type = 'square';
      osc.frequency.value = 2400;
      osc.connect(gain);
      osc.start();
    } else if (!on && osc) {
      osc.stop();
      osc.disconnect();
      osc = null;
    }
  }

  function updateBeep() {
    setBeep(touching && MODES[mode].name === 'Continuity');
  }

  const live = container.querySelector('.mm-live');
  function setMode(i) {
    mode = (i + MODES.length) % MODES.length;
    updateBeep();
    sample(performance.now());
    if (live) live.textContent = `Dial: ${MODES[mode].name}`;
  }

  function setTouching(on) {
    touching = on;
    updateBeep();
    sample(performance.now());
  }

  // ---- Pointer input: drag to spin, click the dial, hold a probe ----
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const hit = (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const found = raycaster.intersectObject(pivot, true)[0];
    if (!found) return null;
    let o = found.object;
    while (o && o !== meter) {
      if (o === dial) return 'dial';
      if (o === blackProbe || o === redProbe) return 'probe';
      o = o.parent;
    }
    return 'meter';
  };

  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    interacted = true;
    const target = hit(e);
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* Pointer already gone */
    }
    drag = { lastX: e.clientX, lastY: e.clientY, lastMove: performance.now(), moved: 0, target };
    if (target === 'probe') setTouching(true);
    vYaw = vPitch = 0;
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!drag) {
      const t = hit(e);
      canvas.style.cursor = t === 'dial' || t === 'probe' ? 'pointer' : 'grab';
      return;
    }
    if (drag.target === 'probe') return;
    const dx = e.clientX - drag.lastX,
      dy = e.clientY - drag.lastY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.lastMove = performance.now();
    if (drag.moved > 4) {
      canvas.style.cursor = 'grabbing';
      yaw += dx * 0.011;
      pitch = Math.max(-0.9, Math.min(0.9, pitch + dy * 0.008));
      vYaw = dx * 0.011;
      vPitch = dy * 0.008;
    }
  });

  const endDrag = (e) => {
    if (!drag) return;
    if (drag.target === 'probe') setTouching(false);
    else if (drag.target === 'dial' && drag.moved <= 4) setMode(mode + (e.shiftKey ? -1 : 1));
    // Keep the spin only if the pointer was still moving when it was released
    if (drag.moved <= 4 || performance.now() - drag.lastMove > 80) vYaw = vPitch = 0;
    drag = null;
    canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault()); // Long-press menu on phones
  canvas.addEventListener('pointercancel', endDrag);

  // ---- Keyboard ----
  container.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      yaw -= 0.3;
      vYaw = 0;
    } else if (e.key === 'ArrowRight') {
      yaw += 0.3;
      vYaw = 0;
    } else if (e.key === 'ArrowUp') pitch = Math.max(-0.9, pitch - 0.2);
    else if (e.key === 'ArrowDown') pitch = Math.min(0.9, pitch + 0.2);
    else if (e.key === 'Enter') setMode(mode + (e.shiftKey ? -1 : 1));
    else if (e.key === ' ') {
      if (!e.repeat) setTouching(true);
    } else return;
    interacted = true;
    e.preventDefault();
  });
  container.addEventListener('keyup', (e) => {
    if (e.key === ' ') setTouching(false);
  });
  container.addEventListener('blur', () => touching && setTouching(false));

  // ---- Size ----
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  // ---- Loop ----
  let raf = 0;
  const clock = new THREE.Clock();
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const now = performance.now();

    // Idle sway until the first interaction
    if (!interacted && !reducedMotion.matches) {
      const t = now / 1000;
      yaw = -0.35 + Math.sin(t * 0.6) * 0.35;
      pitch = 0.12 + Math.sin(t * 0.45) * 0.06;
    } else if (!drag) {
      // Momentum after a flick
      yaw += vYaw;
      pitch = Math.max(-0.9, Math.min(0.9, pitch + vPitch));
      const decay = Math.pow(0.04, dt);
      vYaw *= decay;
      vPitch *= decay;
    }
    pivot.rotation.set(pitch, yaw, 0);

    // Dial eases to the selected position
    const target = (-MODES[mode].angle * Math.PI) / 180;
    dialAngle += (target - dialAngle) * Math.min(1, dt * 14);
    dial.rotation.z = dialAngle;

    // Probe tips move together while held
    touch += ((touching ? 1 : 0) - touch) * Math.min(1, dt * 18);
    if (Math.abs(touch - lastProbeT) > 0.002) {
      placeProbes(touch);
      lastProbeT = touch;
    }

    if (now - lastSample > 350) sample(now);
    renderer.render(scene, camera);
  }

  placeProbes(0);
  sample(performance.now());
  container.classList.add('ready');

  return {
    resume() {
      if (!raf) {
        clock.getDelta();
        frame();
      }
    },
    pause() {
      cancelAnimationFrame(raf);
      raf = 0;
      if (touching) setTouching(false);
    },
  };
}

// ---- Textures ----

function drawPanel(c, { PANEL_W, PANEL_H, DIAL_Y, LCD_Y, JACK_Y }) {
  const ctx = c.getContext('2d');
  const W = c.width,
    H = c.height;
  const px = (x, y) => [(x / PANEL_W + 0.5) * W, (0.5 - y / PANEL_H) * H];
  const unit = W / PANEL_W; // Pixels per scene unit

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#152238');
  g.addColorStop(1, '#0d1626');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Model name and badge
  ctx.fillStyle = '#e8eef5';
  ctx.font = `600 ${0.15 * unit}px Poppins, sans-serif`;
  ctx.textBaseline = 'middle';
  let [x, y] = px(-0.78, 1.45);
  ctx.textAlign = 'left';
  ctx.fillText('ZH-500', x, y);
  ctx.fillStyle = '#6fa8dc';
  ctx.font = `500 ${0.085 * unit}px Poppins, sans-serif`;
  [x, y] = px(0.78, 1.45);
  ctx.textAlign = 'right';
  ctx.fillText('TRUE RMS', x, y);

  // Display bezel
  const [lx, ly] = px(-0.86, LCD_Y + 0.46);
  ctx.fillStyle = '#05080d';
  roundRect(ctx, lx, ly, 1.72 * unit, 0.92 * unit, 0.08 * unit);
  ctx.fill();

  // Mode labels around the dial, with tick marks
  const [dx, dy] = px(0, DIAL_Y);
  ctx.strokeStyle = 'rgba(111, 168, 220, 0.55)';
  ctx.lineWidth = 0.025 * unit;
  ctx.beginPath();
  ctx.arc(dx, dy, 0.53 * unit, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = 'center';
  MODES.forEach((m) => {
    const a = ((m.angle - 90) * Math.PI) / 180;
    ctx.strokeStyle = '#6fa8dc';
    ctx.lineWidth = 0.03 * unit;
    ctx.beginPath();
    ctx.moveTo(dx + Math.cos(a) * 0.5 * unit, dy + Math.sin(a) * 0.5 * unit);
    ctx.lineTo(dx + Math.cos(a) * 0.6 * unit, dy + Math.sin(a) * 0.6 * unit);
    ctx.stroke();
    ctx.fillStyle = m.label === 'OFF' ? '#9aa6b4' : '#e8eef5';
    const size = m.label.length > 2 ? 0.1 : 0.15;
    ctx.font = `600 ${size * unit}px Poppins, sans-serif`;
    ctx.fillText(m.label, dx + Math.cos(a) * 0.76 * unit, dy + Math.sin(a) * 0.76 * unit);
  });

  // Jack labels
  ctx.font = `600 ${0.1 * unit}px Poppins, sans-serif`;
  [
    ['A', -0.55, '#6fa8dc'],
    ['COM', 0, '#e8eef5'],
    ['VΩ', 0.55, '#ff7b7b'],
  ].forEach(([t, jx, col]) => {
    const [tx, ty] = px(jx, JACK_Y - 0.26);
    ctx.fillStyle = col;
    ctx.fillText(t, tx, ty);
  });
  ctx.fillStyle = 'rgba(232, 238, 245, 0.45)';
  ctx.font = `500 ${0.06 * unit}px Poppins, sans-serif`;
  const [cx, cy] = px(0, JACK_Y - 0.43);
  ctx.fillText('CAT III 600V', cx, cy);
}

function drawBackLabel(c) {
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d9e6f2';
  roundRect(ctx, 0, 0, c.width, c.height, 14);
  ctx.fill();
  ctx.fillStyle = '#0d1626';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 30px Poppins, sans-serif';
  ctx.fillText('ZH-500', c.width / 2, 44);
  ctx.font = '500 18px Poppins, sans-serif';
  ctx.fillStyle = '#1d4170';
  ctx.fillText('Calibrated by Zaid', c.width / 2, 86);
}

// Seven-segment display. Segments: a top, b top right, c bottom right, d bottom, e bottom left,
// f top left, g middle.
const SEGMENTS = {
  0: 'abcdef',
  1: 'bc',
  2: 'abged',
  3: 'abgcd',
  4: 'fgbc',
  5: 'afgcd',
  6: 'afgedc',
  7: 'abc',
  8: 'abcdefg',
  9: 'abcdfg',
  '-': 'g',
  O: 'abcdef',
  L: 'def',
  ' ': '',
};

function drawLCD(c, reading, backlit) {
  const ctx = c.getContext('2d');
  const W = c.width,
    H = c.height;
  ctx.fillStyle = backlit ? '#16324f' : '#0b1626';
  ctx.fillRect(0, 0, W, H);
  if (!reading) return; // Off: blank screen

  const on = '#9fd0ff';
  const ghost = 'rgba(159, 208, 255, 0.07)';

  // Indicators along the top
  ctx.font = '600 22px Poppins, sans-serif';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  let ix = 22;
  ['DC', 'AC', 'AUTO', 'BEEP'].forEach((f) => {
    ctx.fillStyle = reading.flags.includes(f) ? on : ghost;
    const label = f === 'BEEP' ? '•)))' : f;
    ctx.fillText(label, ix, 16);
    ix += ctx.measureText(label).width + 20;
  });

  // Digits: parse "0.00" / "O.L" into characters with decimal points, right aligned in 4 cells
  const cells = [];
  for (const ch of reading.text) {
    if (ch === '.') cells[cells.length - 1].dp = true;
    else cells.push({ ch, dp: false });
  }
  while (cells.length < 4) cells.unshift({ ch: ' ', dp: false });

  const cw = 78,
    ch = 128,
    gap = 22,
    top = 62,
    left = 26;
  ctx.save();
  ctx.shadowColor = on;
  cells.forEach((cell, i) => {
    const x = left + i * (cw + gap);
    drawDigit(ctx, cell.ch, x, top, cw, ch, on, ghost);
    ctx.fillStyle = cell.dp ? on : ghost;
    ctx.shadowBlur = cell.dp ? 10 : 0;
    ctx.beginPath();
    ctx.arc(x + cw + gap / 2, top + ch - 4, 6, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  // Unit
  ctx.fillStyle = on;
  ctx.font = '600 40px Poppins, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(reading.unit, W - 18, top + ch);
}

function drawDigit(ctx, chr, x, y, w, h, on, ghost) {
  const lit = SEGMENTS[chr] ?? '';
  const t = 12; // Segment thickness
  const half = h / 2;
  const segs = {
    a: [x + t / 2, y, w - t, t, 'h'],
    g: [x + t / 2, y + half - t / 2, w - t, t, 'h'],
    d: [x + t / 2, y + h - t, w - t, t, 'h'],
    f: [x, y + t / 2, t, half - t, 'v'],
    b: [x + w - t, y + t / 2, t, half - t, 'v'],
    e: [x, y + half + t / 2, t, half - t, 'v'],
    c: [x + w - t, y + half + t / 2, t, half - t, 'v'],
  };
  for (const [name, [sx, sy, sw, sh, dir]] of Object.entries(segs)) {
    const isOn = lit.includes(name);
    ctx.fillStyle = isOn ? on : ghost;
    ctx.shadowBlur = isOn ? 12 : 0;
    // Hexagonal segment: pointed ends like a real seven-segment display
    const p = t / 2;
    ctx.beginPath();
    if (dir === 'h') {
      ctx.moveTo(sx + p, sy);
      ctx.lineTo(sx + sw - p, sy);
      ctx.lineTo(sx + sw, sy + sh / 2);
      ctx.lineTo(sx + sw - p, sy + sh);
      ctx.lineTo(sx + p, sy + sh);
      ctx.lineTo(sx, sy + sh / 2);
    } else {
      ctx.moveTo(sx + sw / 2, sy);
      ctx.lineTo(sx + sw, sy + p);
      ctx.lineTo(sx + sw, sy + sh - p);
      ctx.lineTo(sx + sw / 2, sy + sh);
      ctx.lineTo(sx, sy + sh - p);
      ctx.lineTo(sx, sy + p);
    }
    ctx.closePath();
    ctx.fill();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
