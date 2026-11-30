// ARA Studio — 3D floating video gallery.
// Panels hang like pages around a vertical spine, spiralling upward. The world
// turns slowly on its own; drag left/right to spin, up/down (or scroll) to move
// along the spiral, tap a panel to play it. If the videos carry a `category`,
// a category bar is shown and only one category is in the spiral at a time.
(function () {
  const all = window.GALLERY_VIDEOS || [];
  const stage = document.querySelector('.g-stage');
  const world = document.querySelector('.g-world');
  const modal = document.querySelector('.g-modal');
  const frame = modal.querySelector('.g-frame');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // stable pseudo-random so the layout is the same on every visit
  const rand = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

  let panels = [], n = 0, perTurn = 1, step = 0;
  let pw = 300, R = 90, pitch = 0, span = 0;

  const auto = reduce ? 0 : 0.0025;
  const st = { rot: 0, vel: auto, tilt: -0.18, y: 0, tY: 0 };

  function build(list) {
    world.innerHTML = '';
    n = list.length;
    perTurn = Math.max(1, Math.min(n, 8));
    step = (Math.PI * 2) / perTurn;
    panels = list.map((v, i) => {
      const el = document.createElement('div');
      el.className = 'g-panel';
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', v.title || 'Play video');
      el.dataset.id = v.id;
      const img = document.createElement('img');
      img.loading = 'eager';
      img.decoding = 'async';
      img.alt = '';
      img.src = `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`;
      el.appendChild(img);
      world.appendChild(el);
      return {
        el,
        theta: i * step + (rand(i, 1) - 0.5) * step * 0.5,
        yaw: (rand(i, 2) - 0.5) * 0.9,
        lift: (rand(i, 3) - 0.5) * 0.5,
        idx: i,
      };
    });
    measure();
    st.y = st.tY = 0;
  }

  function measure() {
    const vw = window.innerWidth, vh = window.innerHeight;
    pw = Math.round(Math.max(150, Math.min(340, vw * (vw < 700 ? 0.4 : 0.22))));
    document.documentElement.style.setProperty('--pw', pw + 'px');
    R = pw * 0.55;
    const ph = pw * 9 / 16;
    pitch = n > perTurn ? (ph * 1.6) / perTurn : 0;
    span = pitch * Math.max(0, n - 1);
    stage.style.perspective = Math.max(700, Math.min(vw, vh) * 1.6) + 'px';
  }
  window.addEventListener('resize', measure);

  function render() {
    world.style.transform = `translateZ(${-pw * 1.5}px) rotateX(${st.tilt}rad) rotateY(${st.rot}rad)`;
    for (const p of panels) {
      const y = p.idx * pitch - span / 2 - st.y + p.lift * pw * 0.12;
      const dy = Math.abs(y) / (window.innerHeight * 0.55);
      p.el.style.opacity = String(Math.max(0, Math.min(1, 1.25 - dy)));
      p.el.style.transform =
        `rotateY(${p.theta}rad) translate3d(${R + pw / 2}px, ${-y}px, 0) rotateY(${p.yaw}rad)`;
    }
  }

  function tick() {
    st.rot += st.vel;
    st.vel += (auto - st.vel) * 0.02;
    st.y += (st.tY - st.y) * 0.1;
    render();
    requestAnimationFrame(tick);
  }

  // drag / swipe
  let down = null, moved = 0;
  stage.addEventListener('pointerdown', (e) => {
    down = { lx: e.clientX, ly: e.clientY };
    moved = 0;
    document.body.classList.add('dragging');
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!down) {
      if (e.pointerType === 'mouse') st.tilt = -0.18 + ((e.clientY / window.innerHeight) - 0.5) * 0.25;
      return;
    }
    const dx = e.clientX - down.lx, dy = e.clientY - down.ly;
    down.lx = e.clientX; down.ly = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    st.vel = dx * 0.004;
    st.rot += dx * 0.004;
    st.tY = clampY(st.tY + dy * 1.2);
  });
  stage.addEventListener('pointerup', (e) => {
    if (!down) return;
    document.body.classList.remove('dragging');
    if (moved < 8) {
      const hit = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.classList && el.classList.contains('g-panel'));
      if (hit) open(hit.dataset.id);
    }
    down = null;
  });
  stage.addEventListener('pointercancel', () => { down = null; document.body.classList.remove('dragging'); });

  function clampY(v) { return Math.max(-span / 2 - 40, Math.min(span / 2 + 40, v)); }
  window.addEventListener('wheel', (e) => {
    if (modal.classList.contains('open')) return;
    st.tY = clampY(st.tY + e.deltaY * 0.6);
    st.vel += e.deltaY * 0.00004;
  }, { passive: true });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') st.vel = -0.03;
    if (e.key === 'ArrowRight') st.vel = 0.03;
    if (e.key === 'ArrowUp') st.tY = clampY(st.tY - pitch * 3);
    if (e.key === 'ArrowDown') st.tY = clampY(st.tY + pitch * 3);
  });

  // player
  function open(id) {
    frame.innerHTML = `<iframe src="https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Video"></iframe>`;
    modal.classList.add('open');
  }
  function close() {
    modal.classList.remove('open');
    frame.innerHTML = '';
  }
  modal.querySelector('.g-close').addEventListener('click', close);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });

  // categories
  const cats = [...new Set(all.map((v) => v.category).filter(Boolean))];
  if (cats.length) {
    const labels = window.GALLERY_CATEGORY_LABELS || {};
    const bar = document.createElement('nav');
    bar.className = 'g-cats';
    bar.setAttribute('aria-label', 'Kategori');
    const show = (c) => {
      bar.querySelectorAll('.g-cat').forEach((b) => b.classList.toggle('active', b.dataset.cat === c));
      build(all.filter((v) => v.category === c));
    };
    cats.forEach((c) => {
      const b = document.createElement('button');
      b.className = 'g-cat';
      b.dataset.cat = c;
      b.textContent = labels[c] || c;
      b.addEventListener('click', () => show(c));
      bar.appendChild(b);
    });
    document.body.appendChild(bar);
    show(cats[0]);
  } else {
    build(all);
  }

  render();
  requestAnimationFrame(tick);
})();
