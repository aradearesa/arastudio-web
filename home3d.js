// ARA Studio — 3D category cards on the homepage.
// One WebGL canvas sits behind the page; each card is drawn into its own
// scissored viewport. If WebGL is unavailable the cards keep their images.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const PALETTE = {
  cream: 0xf8f6f0,
  cream2: 0xf2efe9,
  dark: 0x2b2d2f,
  muted: 0x4a4d50,
  sage: 0x94a896,
  sageLight: 0xcbd5c0,
};

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function init() {
  const canvas = document.createElement('canvas');
  canvas.id = 'home3d';
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) {
    return; // keep image fallback
  }
  document.body.prepend(canvas);
  document.body.classList.add('is-3d');

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setScissorTest(true);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const cards = [...document.querySelectorAll('.category-card[data-scene]')];
  const builders = { booth: buildBooth, motion3d: buildMotion3D, motion2d: buildMotion2D, video: buildVideo };
  const views = cards.map((el) => {
    const view = builders[el.dataset.scene]();
    view.el = el;
    view.speed = 1;
    view.target = 1;
    el.addEventListener('pointerenter', () => (view.target = 2.4));
    el.addEventListener('pointerleave', () => (view.target = 1));
    if (view.scene && !view.scene.environment) view.scene.environment = envTex;
    return view;
  });

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', resize);
  resize();

  const clock = new THREE.Clock();
  let running = true;
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) { clock.getDelta(); loop(); }
  });

  function loop() {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    renderer.setScissorTest(false);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.setScissorTest(true);
    const H = renderer.domElement.clientHeight;
    for (const v of views) {
      const r = v.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > H || r.right < 0 || r.left > renderer.domElement.clientWidth) continue;
      v.speed += (v.target - v.speed) * Math.min(1, dt * 4);
      if (!reduceMotion) v.time = (v.time || 0) + dt * v.speed;
      v.update(v.time || 0.6);
      const width = r.right - r.left, height = r.bottom - r.top;
      const bottom = H - r.bottom;
      renderer.setViewport(r.left, bottom, width, height);
      renderer.setScissor(r.left, bottom, width, height);
      v.camera.aspect = width / height;
      if (v.camera.isOrthographicCamera) {
        const a = width / height;
        v.camera.left = -a; v.camera.right = a; v.camera.top = 1; v.camera.bottom = -1;
      }
      v.camera.updateProjectionMatrix();
      renderer.render(v.scene, v.camera);
    }
    requestAnimationFrame(loop);
  }
  loop();
}

function std(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...opts });
}

// 1. 3D Booth & Event — a miniature exhibition booth on a turntable.
function buildBooth() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.dark);
  const camera = new THREE.PerspectiveCamera(32, 0.75, 0.1, 100);
  camera.position.set(0, 4.2, 13);
  camera.lookAt(0, 1.3, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, PALETTE.dark, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(4, 7, 5);
  scene.add(key);

  const rig = new THREE.Group();
  scene.add(rig);

  // floor & platform
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.12, 48), std(PALETTE.muted, { roughness: 0.9 }));
  floor.position.y = -0.06;
  rig.add(floor);
  const plat = new THREE.Mesh(new THREE.BoxGeometry(4, 0.16, 3), std(PALETTE.cream2));
  plat.position.y = 0.08;
  rig.add(plat);

  // L-shaped walls
  const wallMat = std(PALETTE.cream);
  const back = new THREE.Mesh(new THREE.BoxGeometry(4, 2.6, 0.12), wallMat);
  back.position.set(0, 1.46, -1.44);
  rig.add(back);
  const side = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 3), wallMat);
  side.position.set(-1.94, 1.46, 0);
  rig.add(side);

  // header fascia with accent band
  const header = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.5, 0.5), std(PALETTE.sage));
  header.position.set(0, 2.95, -1.2);
  rig.add(header);

  // glowing screen on back wall
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.05),
    new THREE.MeshStandardMaterial({ color: 0x111111, emissive: PALETTE.sageLight, emissiveIntensity: 0.9 })
  );
  screen.position.set(0.55, 1.75, -1.37);
  rig.add(screen);

  // counter
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.95, 0.6), std(PALETTE.sage));
  counter.position.set(0.7, 0.63, 0.75);
  rig.add(counter);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.7), std(PALETTE.cream));
  top.position.set(0.7, 1.13, 0.75);
  rig.add(top);

  // display plinths with products
  const products = [];
  [[-1.2, -0.6], [-1.2, 0.5]].forEach(([x, z], i) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.5), std(PALETTE.cream));
    p.position.set(x, 0.56, z);
    rig.add(p);
    const prod = new THREE.Mesh(
      i ? new THREE.IcosahedronGeometry(0.2, 0) : new THREE.TorusGeometry(0.16, 0.07, 12, 24),
      std(PALETTE.sage, { metalness: 0.6, roughness: 0.25 })
    );
    prod.position.set(x, 1.2, z);
    rig.add(prod);
    products.push(prod);
  });

  // spotlights on a truss
  const truss = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.06, 0.06), std(0x222222));
  truss.position.set(0, 3.3, 0.4);
  rig.add(truss);
  const beams = [];
  [-1.2, 0, 1.2].forEach((x) => {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.22, 12), std(0x222222));
    lamp.position.set(x, 3.15, 0.4);
    rig.add(lamp);
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 2.9, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfff4d6, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide })
    );
    beam.position.set(x, 1.65, 0.4);
    rig.add(beam);
    beams.push(beam);
  });

  return {
    scene, camera,
    update(t) {
      rig.rotation.y = -0.45 + Math.sin(t * 0.35) * 0.35;
      products.forEach((p, i) => { p.rotation.y = t * (1 + i); p.position.y = 1.2 + Math.sin(t * 2 + i) * 0.05; });
      beams.forEach((b, i) => (b.material.opacity = 0.06 + 0.04 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * 2))));
      screen.material.emissiveIntensity = 0.7 + 0.3 * Math.sin(t * 1.5);
    },
  };
}

// 2. 3D Motion — twisting metallic knot with orbiting particles.
function buildMotion3D() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1f2a22);
  const camera = new THREE.PerspectiveCamera(35, 0.75, 0.1, 100);
  camera.position.set(0, 0, 8.4);

  const knot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1, 0.32, 160, 24, 2, 3),
    new THREE.MeshPhysicalMaterial({ color: PALETTE.sageLight, metalness: 0.85, roughness: 0.18, clearcoat: 1 })
  );
  scene.add(knot);

  const count = 160;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seeds = [];
  for (let i = 0; i < count; i++) seeds.push([Math.random() * Math.PI * 2, 1.8 + Math.random() * 1.2, (Math.random() - 0.5) * 2.4, 0.3 + Math.random()]);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.05, transparent: true, opacity: 0.85 }));
  scene.add(pts);

  return {
    scene, camera,
    update(t) {
      knot.rotation.x = t * 0.4;
      knot.rotation.y = t * 0.6;
      const s = 1 + Math.sin(t * 1.3) * 0.06;
      knot.scale.setScalar(s);
      for (let i = 0; i < count; i++) {
        const [a, r, y, sp] = seeds[i];
        const ang = a + t * sp * 0.6;
        pos[i * 3] = Math.cos(ang) * r;
        pos[i * 3 + 1] = y + Math.sin(t * sp + a) * 0.2;
        pos[i * 3 + 2] = Math.sin(ang) * r;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// 3. 2D Motion — flat shapes bouncing with motion-graphics easing.
function buildMotion2D() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.cream2);
  const camera = new THREE.OrthographicCamera(-0.75, 0.75, 1, -1, 0.1, 10);
  camera.position.z = 5;
  const flat = (c) => new THREE.MeshBasicMaterial({ color: c });

  const shapes = [];
  const add = (geo, color, x, y, phase, kind) => {
    const m = new THREE.Mesh(geo, flat(color));
    m.position.set(x, y, 0);
    scene.add(m);
    shapes.push({ m, x, y, phase, kind });
  };
  add(new THREE.CircleGeometry(0.22, 48), PALETTE.sage, -0.35, 0.15, 0, 'bounce');
  add(new THREE.PlaneGeometry(0.36, 0.36), PALETTE.dark, 0.3, 0.25, 0.8, 'spin');
  add(new THREE.CircleGeometry(0.2, 3), 0xe07a5f, 0.05, -0.35, 1.6, 'pop');
  add(new THREE.RingGeometry(0.1, 0.16, 48), PALETTE.muted, -0.3, -0.45, 2.2, 'pop');
  add(new THREE.PlaneGeometry(0.7, 0.05), PALETTE.sage, 0.2, -0.62, 0.4, 'slide');
  add(new THREE.PlaneGeometry(0.45, 0.05), PALETTE.dark, 0.08, -0.72, 0.9, 'slide');

  const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

  return {
    scene, camera,
    update(t) {
      for (const s of shapes) {
        const cyc = ((t * 0.5 + s.phase) % 2) / 2; // 0..1
        if (s.kind === 'bounce') {
          s.m.position.y = s.y + Math.abs(Math.sin(t * 2.2 + s.phase)) * 0.35;
          const sq = 1 - Math.max(0, 0.18 - Math.abs(Math.sin(t * 2.2 + s.phase))) * 1.5;
          s.m.scale.set(2 - sq, sq, 1);
        } else if (s.kind === 'spin') {
          s.m.rotation.z = easeOutBack(Math.min(1, (cyc * 2) % 1)) * Math.PI / 2 + Math.floor(cyc * 2) * Math.PI / 2;
        } else if (s.kind === 'pop') {
          const k = cyc < 0.5 ? easeOutBack(Math.min(1, cyc * 3)) : 1 - Math.max(0, (cyc - 0.85) / 0.15);
          s.m.scale.setScalar(Math.max(0.001, k));
          s.m.rotation.z = t * 0.6;
        } else if (s.kind === 'slide') {
          const k = cyc < 0.5 ? easeOutBack(Math.min(1, cyc * 2.5)) : 1 - Math.max(0, (cyc - 0.8) / 0.2);
          s.m.scale.x = Math.max(0.001, k);
        }
      }
    },
  };
}

// 4. Video — a clapperboard that snaps, with a floating play button.
function buildVideo() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x232527);
  const camera = new THREE.PerspectiveCamera(32, 0.75, 0.1, 100);
  camera.position.set(0, 0.4, 7.5);
  camera.lookAt(0, 0.2, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222222, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(3, 5, 6);
  scene.add(key);

  const board = new THREE.Group();
  scene.add(board);
  const slate = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, 0.12), std(0x1a1a1a, { roughness: 0.7 }));
  slate.position.y = -0.3;
  board.add(slate);
  for (let i = 0; i < 3; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.03, 0.01), new THREE.MeshBasicMaterial({ color: 0xdddddd }));
    line.position.set(0, -0.05 - i * 0.4, 0.07);
    board.add(line);
  }

  const stripes = (w) => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.32, 0.12), std(0x111111));
    g.add(base);
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, 0.13), std(0xf5f5f5));
      s.position.x = -w / 2 + 0.22 + i * 0.4;
      s.rotation.z = 0.5;
      g.add(s);
    }
    return g;
  };
  const bottomBar = stripes(2.4);
  bottomBar.position.y = 0.66;
  board.add(bottomBar);

  const hinge = new THREE.Group();
  hinge.position.set(-1.2, 0.82, 0);
  board.add(hinge);
  const clap = stripes(2.4);
  clap.position.set(1.2, 0.17, 0);
  hinge.add(clap);

  const play = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.08, 3),
    std(PALETTE.sage, { metalness: 0.3, roughness: 0.3, emissive: PALETTE.sage, emissiveIntensity: 0.25 })
  );
  play.rotation.x = Math.PI / 2;
  play.position.set(0, -0.35, 0.9);
  scene.add(play);

  return {
    scene, camera,
    update(t) {
      const cyc = (t * 0.6) % 1;
      // open slowly, snap shut fast
      const open = cyc < 0.75 ? Math.sin((cyc / 0.75) * Math.PI / 2) : 1 - Math.pow((cyc - 0.75) / 0.25, 0.4);
      hinge.rotation.z = open * 0.45;
      board.rotation.y = Math.sin(t * 0.5) * 0.35;
      board.rotation.x = Math.sin(t * 0.4) * 0.08;
      const hit = cyc > 0.97 || cyc < 0.04 ? 1.04 : 1;
      board.scale.setScalar(hit);
      play.rotation.y = t * 1.2;
      play.position.y = -0.35 + Math.sin(t * 1.6) * 0.06;
    },
  };
}

init();
