// ARA Studio — curved corridor of video panels.
// The camera stands inside a cylinder: panels in front look small and far,
// panels at the sides wrap around and grow toward the viewer. The belt drifts
// slowly; drag or swipe sideways to scroll it, tap a panel to play the video.
(function () {
  const all = window.GALLERY_VIDEOS || [];
  const stage = document.querySelector('.corridor');
  const world = stage.querySelector('.corridor-world');
  const player = document.querySelector('.player');
  const frame = player.querySelector('.player-frame');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const SHAPES = [16 / 9];   // every panel is a true 16:9 frame; only perspective bends the edges
  let panels = [], belt = 1, R = 800, H = 220, gap = 0.02;
  const st = { off: 0, vel: 0 };
  const auto = reduce ? 0 : 0.00045;

  // Day stamp on thumbnail URLs: when a thumbnail is changed on YouTube, the
  // site picks up the new one within a day instead of showing a cached copy.
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  function thumb(img, id) {
    const fallback = `https://i.ytimg.com/vi/${id}/hqdefault.jpg?d=${day}`;
    img.src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg?d=${day}`;
    img.onload = () => { if (img.naturalWidth <= 120 && img.src !== fallback) img.src = fallback; };
    img.onerror = () => { img.onerror = null; img.src = fallback; };
  }

  function measure() {
    const vw = window.innerWidth, sh = stage.clientHeight;
    R = Math.max(520, vw * (vw < 700 ? 1.5 : 0.82));
    stage.style.perspective = Math.round(R * (vw < 700 ? 0.42 : 0.5)) + 'px';
    H = sh * (vw < 700 ? 1.2 : 1.15);       // world height; perspective shrinks the far ones
    gap = 14 / R;
  }

  function build(list) {
    world.innerHTML = '';
    panels = [];
    if (!list.length) return;
    measure();
    // repeat the list until the belt wraps the whole circle
    let seq = [], ang = 0, k = 0;
    while (ang < Math.PI * 2 || k < list.length) {
      const v = list[k % list.length];
      const ar = SHAPES[k % SHAPES.length];
      const w = H * ar;
      seq.push({ v, w, start: ang });
      ang += w / R + gap;
      k++;
      if (k > 400) break;
    }
    belt = ang;
    panels = seq.map((s) => {
      const el = document.createElement('div');
      el.className = 'panel';
      el.dataset.id = s.v.id;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', s.v.title || 'Play video');
      el.style.width = s.w + 'px';
      el.style.height = H + 'px';
      el.style.marginLeft = -s.w / 2 + 'px';
      el.style.marginTop = -H / 2 + 'px';
      const img = document.createElement('img');
      img.alt = '';
      img.decoding = 'async';
      thumb(img, s.v.id);
      el.appendChild(img);
      world.appendChild(el);
      return { el, s, center: s.start + (s.w / R) / 2, shown: true };
    });
  }

  function render() {
    const limit = 1.75;                        // ~100° each side
    for (const p of panels) {
      let a = p.center + st.off;
      a = ((a % belt) + belt) % belt;
      if (a > belt / 2) a -= belt;
      const show = Math.abs(a) < limit;
      if (show !== p.shown) { p.el.style.visibility = show ? 'visible' : 'hidden'; p.shown = show; }
      if (!show) continue;
      p.el.style.transform = `rotateY(${-a}rad) translateZ(${-R}px)`;
    }
  }

  function tick() {
    st.off += auto + st.vel;
    st.vel *= 0.94;
    render();
    requestAnimationFrame(tick);
  }

  // drag / swipe
  let down = null, moved = 0;
  stage.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX };
    moved = 0;
    stage.classList.add('dragging');
  });
  window.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    down.x = e.clientX;
    moved += Math.abs(dx);
    const d = -dx / R * 1.6;
    st.off += d;
    st.vel = d * 0.6;
  });
  window.addEventListener('pointerup', (e) => {
    if (!down) return;
    stage.classList.remove('dragging');
    if (moved < 8) {
      const hit = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.classList && el.classList.contains('panel'));
      if (hit) open(hit.dataset.id);
    }
    down = null;
  });
  window.addEventListener('pointercancel', () => { down = null; stage.classList.remove('dragging'); });
  stage.addEventListener('dragstart', (e) => e.preventDefault());

  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => build(current), 150); });

  // player
  function open(id) {
    frame.innerHTML = `<iframe src="https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Video"></iframe>`;
    player.classList.add('open');
  }
  function close() { player.classList.remove('open'); frame.innerHTML = ''; }
  player.querySelector('.player-close').addEventListener('click', close);
  player.addEventListener('click', (e) => { if (e.target === player) close(); });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') st.vel = -0.02;
    if (e.key === 'ArrowRight') st.vel = 0.02;
  });

  // mobile menu
  const header = document.querySelector('.site-header');
  const btn = header && header.querySelector('.menu-btn');
  if (btn) btn.addEventListener('click', () => header.classList.toggle('open'));

  // categories (Video page)
  let current = all;
  const bar = document.querySelector('.cats');
  const cats = [...new Set(all.map((v) => v.category).filter(Boolean))];
  if (bar && cats.length) {
    const labels = window.GALLERY_CATEGORY_LABELS || {};
    const show = (c) => {
      bar.querySelectorAll('.cat').forEach((b) => b.classList.toggle('active', b.dataset.cat === c));
      current = all.filter((v) => v.category === c);
      st.off = 0;
      build(current);
    };
    cats.forEach((c) => {
      const b = document.createElement('button');
      b.className = 'cat';
      b.dataset.cat = c;
      b.textContent = labels[c] || c;
      b.addEventListener('click', () => show(c));
      bar.appendChild(b);
    });
    show(cats[0]);
  } else {
    build(current);
  }

  render();
  requestAnimationFrame(tick);
})();
