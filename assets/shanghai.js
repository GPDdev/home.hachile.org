(() => {
  const canvas = document.querySelector('canvas.hero-art');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  const compact = matchMedia('(max-width: 680px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sky = document.createElement('canvas');
  const stars = document.createElement('canvas');
  const orb = document.createElement('canvas');
  const clouds = document.createElement('canvas');
  const city = document.createElement('canvas');
  const track = document.createElement('canvas');
  const trees = document.createElement('canvas');
  const train = document.createElement('canvas');
  const windowColors = ['#6198ac', '#ffca93'];
  const lights = [];
  const carriageWidth = 42;
  train.width = carriageWidth * 5 + 5;
  train.height = 16;
  let stop, railY, lastTheme, horizon, orbitX;

  function drawCity(w, h, small, day) {
    const color = (night, light) => day ? light : night;
    canvas.width = w;
    canvas.height = h;
    // World origin at the Pudong waterfront. The desktop left edge sits under the intro.
    const ox = Math.round(w * (small ? .62 : .779));
    const oy = Math.round(h * .735);
    horizon = oy;
    // Keep the sun and moon clear of the tower on either side of the compact breakpoint.
    orbitX = small ? 8 : -19;
    const scale = small ? .63 : 1;
    let seed = 84;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const roll = n => Math.floor(random() * n);
    function rect(x, y, width, height, fill, brush = ctx) {
      brush.fillStyle = fill;
      brush.fillRect(Math.round(x), Math.round(y), width, height);
    }
    function line(x, y, endX, endY, fill) {
      const n = Math.ceil(Math.max(Math.abs(endX - x), Math.abs(endY - y)));
      for (let i = 0; i <= n; i++) rect(x + (endX - x) * i / n, y + (endY - y) * i / n, 1, 1, fill);
    }
    function disc(x, y, radius, fill, brush = ctx) {
      for (let i = -radius; i <= radius; i++) {
        const r = Math.round(Math.sqrt(radius * radius - i * i));
        rect(x - r, y + i, r * 2 + 1, 1, fill, brush);
      }
    }
    // Rasterize each depth once. Scroll frames only composite integer-pixel layers.
    function cache(layer) {
      layer.width = w;
      layer.height = h;
      layer.getContext('2d').drawImage(canvas, 0, 0);
      ctx.clearRect(-ox, -oy, w, h);
    }
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    const shades = day
      ? ['#69b8e2', '#88d1f1', '#b0e6f7', '#d8f3f5', '#fff3cd', '#61bdd5', '#267995']
      : ['#0d182b', '#132d49', '#1c5168', '#539799', '#f6b980', '#183651', '#060f1c'];
    [0, .25, .47, .63, .735, .74, 1].forEach((at, i) => gradient.addColorStop(at, shades[i]));
    rect(0, 0, w, h, gradient);
    ctx.save();
    ctx.translate(ox, oy);
    cache(sky);

    const mx = small ? 55 : -54, my = -oy * (small ? .72 : .67);
    if (!day) {
      for (let i = 0; i < 160; i++) {
        const x = random() * w - ox, y = -oy * random();
        rect(x, y, 1, 1, 'rgba(204,249,255,' + random() * .8 + ')');
        if (i % 21 === 1) {
          rect(x - 1, y, 3, 1, '#aff4ec88');
          rect(x, y - 1, 1, 3, '#dffbffbb');
        }
      }
      cache(stars);
    }
    for (let j = 36; j > 12; j -= 3) disc(mx, my, j, color('#cbffff08', '#ffffde17'));
    disc(mx, my, 12, color('#fff6cf', '#fff6bd'));
    if (day) disc(mx, my, 10, '#fffcdf');
    else {
      disc(mx - 4, my - 3, 2, '#ffe6b8');
      rect(mx - 8, my, 3, 1, '#ffe6b8');
      rect(mx + 5, my + 4, 4, 2, '#ffebbe');
    }
    cache(orb);
    if (day) {
      for (const [x, y] of [[-107, -69], [29, -72], [88, -50], [-47, -49]]) {
        const top = Math.round(y * scale);
        disc(x - 10, top, 6, '#fffdf5');
        disc(x, top - 3, 9, '#fffdf5');
        disc(x + 11, top, 5, '#fffdf5');
        rect(x - 20, top + 1, 42, 4, '#fffdf5');
        rect(x - 17, top + 4, 36, 2, '#e3f7ff');
      }
    }
    for (let i = 0; i < 19; i++) {
      const x = random() * 300 - 170, y = -9 - random() * oy * .56;
      for (let j = 0; j < 10; j++) {
        const fill = j < 5 ? color('#ffeeaf27', '#ffffff60') : color('#9fdfe412', '#f3feff4a');
        rect(x + random() * 36 - 9, y - Math.floor(j / 3) * 2, Math.round(5 + random() * 19), 1 + j % 2, fill);
      }
    }

    cache(clouds);
    // Use the same buildings and window positions when switching between day and night.
    seed = 331;
    for (const [base, height] of [[color('#336171', '#91c6d9'), 30], [color('#16364c', '#639fb8'), 20]]) {
      for (let i = -ox; i < w - ox; i += 3 + roll(7)) {
        const levels = 4 + roll(height), width = 4 + roll(9);
        rect(i, -levels, width, levels, base);
        rect(i + 2, -levels - 2, width - 4, 3, base);
        rect(i, -levels, 1, levels, '#e5fbfa33');
        if (random() < .4) rect(i + 3, -levels - 7, 1, 7, base);
        for (let x = i + 2; x < i + width - 1; x += 2) {
          for (let y = -levels + 2; y < -2; y += 3) {
            if (random() < .42) rect(x, y, 1, 1, random() < .39 ? color('#ffd59e', '#daf4ee') : color('#73acbc', '#467fa5'));
          }
        }
      }
    }
    function tower(x, height, width, taper, base) {
      height = Math.round(height * scale);
      for (let i = 0; i < height; i++) {
        const t = i / height, inset = Math.floor(taper * t);
        const left = x + inset + Math.floor(t * t * taper), span = width - inset * 2;
        rect(left, -i, span, 1, base);
        rect(left, -i, 1, 1, color('#83b7bc', '#e8f8f3'));
        rect(left + span - 2, -i, 2, 1, color('#101d39', '#306783'));
        if (i % 3 === 0) {
          for (let j = 2; j < span - 2; j += 2) {
            if (random() > .36) rect(j + left, -i, 1, 1, random() > .2 ? color(windowColors[0], '#92cfe0') : color(windowColors[1], '#fff9db'));
          }
        }
        if (taper > 3) rect(left + Math.floor((span - 3) * (.8 - .7 * t)), -i, 2, 1, color('#5eb1b4', '#a9ece8'));
      }
      rect(x + taper * 2, -height, width - taper * 2, 1, color('#99ead7', '#ffffff'));
      rect(x + Math.floor(width / 2), -height - 2, 1, 1, '#f49386');
    }
    tower(32, 79, 16, 2, color('#19324a', '#538ab1'));
    tower(10, 101, 21, 5, color('#14304b', '#4888a3'));
    for (let j = 0; j < 7; j++) tower(-6 + j, 37 + j * 6, 22 - 2 * j, 0, color('#28475a', '#67a8bc'));
    tower(58, 48, 13, 0, color('#20394d', '#50809f'));
    tower(73, 37, 19, 1, color('#2a5867', '#6295ae'));

    // Oriental Pearl Tower
    const px = -22;
    const steel = color('#17334b', '#446880');
    rect(px - 1, -90 * scale, 3, Math.round(90 * scale), color('#233850', '#728ca4'));
    rect(px, -108 * scale, 1, Math.round(108 * scale), steel);
    rect(px, -108 * scale, 1, 2, '#ff998e');
    for (const j of [-1, 1]) {
      line(px + j * 2, -33 * scale, px + j * 12, 0, steel);
      line(px + j * 3, -34 * scale, px + j * 13, 0, steel);
      rect(px + j * 2, -74 * scale, 1, Math.round(73 * scale), color('#24506a', '#94afbb'));
    }
    for (const [level, radius] of [[89, 2], [69, 6], [31, 10]]) {
      const y = -Math.round(level * scale), r = Math.round(radius * (small ? .77 : 1));
      disc(px, y, r, color('#1c233f', '#7a4a68'));
      disc(px - 1, y - 1, r - 1, color('#b35f6e', '#eb7282'));
      rect(px - r, y, r * 2 + 1, 2, color('#29354b', '#585773'));
      rect(px - r + 1, y - 2, r * 2 - 1, 1, '#ffcba1');
      if (r > 2) rect(px - r + 2, y + 3, r * 2 - 3, 1, '#e5907d');
    }
    tower(-89, 42, 15, 1, color('#19314c', '#487999'));
    tower(-65, 35, 14, 1, color('#1b394e', '#447997'));
    tower(-113, 56, 14, 0, color('#28516a', '#72a9c0'));
    tower(48, 29, 22, 2, color('#152d46', '#306783'));
    for (let i = 0; i < 40; i++) {
      const x = random() * 300 - 190, height = roll(12) + 4;
      rect(x, -height, 8, height, color('#0e263b', '#3a6e83'));
      rect(x + 1, -height, 6, 1, random() > .55 ? color('#579291', '#9cd9d3') : '#d89e73');
    }
    rect(-ox, 0, w, 2, color('#0e1e31', '#326075'));
    rect(-ox, 2, w, 1, color('#5f969d', '#abeaf3'));
    const reflections = day
      ? ['#54a9b9aa', '#ddffff99', '#98e7d666', '#316a9799', '#fff8c8aa']
      : ['#3a7188aa', '#72adc599', '#98e7d666', '#13223f99', '#f4c08b99'];
    for (let j = 0; j < 500; j++) {
      rect(random() * 300 - 190, random() * (h - oy - 5) + 3, 1 + roll(7), 1, reflections[roll(5)]);
    }
    const fy = h - oy - 11, rail = color('#081626', '#275469');
    for (let i = -ox; i < w - ox + 30; i += 47) {
      rect(i, fy, 6, 15, rail);
      rect(i - 3, fy + 4, 12, 3, rail);
      rect(i, fy + 6, 1, 9, color('#245066', '#587a8b'));
    }
    rect(-ox, fy, w, 5, rail);
    rect(-ox, fy, w, 1, '#708999');
    rect(-ox, fy + 3, w, 1, color('#16324b', '#58809a'));
    for (let x = -148; x < w - ox; x += 63) {
      rect(x, fy - 34, 2, 34, rail);
      rect(x - 3, fy - 31, 12, 1, rail);
      line(x, fy - 29, x + 6, fy - 31, rail);
      line(x, fy - 34, x + 31, fy - 29, rail);
      line(x + 31, fy - 29, x + 63, fy - 34, rail);
    }
    rect(-ox, fy - 24, w, 1, rail);
    cache(city);
    ctx.restore();

    // Cache the narrow moving strip, including a separate foreground for occlusion.
    stop = ox - 103;
    railY = h - 11 - train.height;
    track.width = trees.width = w;
    track.height = train.height;
    trees.height = 32;
    const strip = track.getContext('2d');
    strip.drawImage(sky, 0, -railY);
    strip.drawImage(city, 0, -railY);
    const front = trees.getContext('2d');
    for (let x = -ox; x < w - ox + 8; x += 5) {
      if (x >= -125 && x <= 93) continue;
      const height = random() * 22 + 3;
      for (let j = 0; j < height; j += 4) {
        disc(ox + x + random() * 6, trees.height - j, 3 + roll(4), color('#081625', '#165661'), front);
      }
    }

    // Rolling stock is rasterized once per palette and size, never per animation frame.
    const car = train.getContext('2d');
    car.clearRect(0, 0, train.width, train.height);
    function panel(x, y, width, height, fill) {
      car.fillStyle = fill;
      car.fillRect(x, y, width, height);
    }
    for (let j = 0; j < 5; j++) {
      const x = 4 + j * carriageWidth;
      panel(x, 2, 41, 12, color('#accbc9', '#e6eff0'));
      panel(x - 1, 4, 42, 8, '#cbe5db');
      panel(x, 4, 41, 5, '#12374c');
      panel(x, 11, 41, 2, '#188e86');
      panel(x, 14, 41, 2, '#0d182a');
      panel(x + 12, 0, 18, 2, '#244862');
      for (let m = 0; m < 8; m++) {
        const dx = x + m * 5 + 1;
        panel(dx, 5, 4, 3, random() > .2 ? color('#ffdb98', '#618eaa') : '#71b0ac');
        if (random() > .4) panel(dx, 7, 2, 1, '#576671');
        if (m === 1 || m === 5) {
          panel(dx - 1, 3, 1, 11, '#4c848d');
          panel(dx + 1, 3, 1, 11, '#4c848d');
        }
      }
    }
    panel(1, 5, 4, 8, '#17324b');
    panel(0, 10, 4, 2, '#fff0c0');
    panel(1, 12, 8, 2, '#29948e');

    // Sample only visible panes after the overlapping towers have been drawn.
    lights.length = 0;
    if (!day) {
      const colors = windowColors.map(hex => parseInt(hex.slice(1), 16));
      const pixels = city.getContext('2d').getImageData(0, 0, w, oy).data;
      for (let y = oy - 3; y > 0; y -= 3) {
        for (let x = 0; x < w; x++) {
          const i = 4 * (y * w + x);
          const pane = colors.indexOf((pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]);
          if (pane < 0 || random() > .21) continue;
          lights.push({ x, y, color: pane ? '#ffd69e' : '#8ac4ce',
            period: 9000 + roll(14000), phase: random() });
        }
      }
    }
  }

  function paintLights() {
    if (!lights.length || reduced.matches) return;
    const now = performance.now();
    ctx.save();
    for (const { x, y, color, period, phase } of lights) {
      const t = (now / period + phase) % 1;
      // A brief fade at each end, with longer periods of steady light and darkness.
      const level = Math.max(0, Math.min(1, t * 10, (.66 - t) * 10));
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#193149';
      ctx.fillRect(x, y, 1, 1);
      ctx.globalAlpha = level * level * (3 - 2 * level);
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.restore();
  }

  let travel = 0, scroll = 0;
  function paintTrain() {
    ctx.drawImage(track, 0, railY);
    const loop = canvas.width + train.width;
    const offset = loop * travel * travel * (3 - 2 * travel) + scroll * canvas.width * .46;
    const x = Math.round(stop - offset % loop);
    ctx.drawImage(train, x, railY);
    if (x < 0) ctx.drawImage(train, x + loop, railY);
    ctx.drawImage(trees, 0, trees.height - 11 - train.height, trees.width, train.height,
      0, railY, trees.width, train.height);
  }

  function paintScene() {
    const h = canvas.height;
    const bottom = canvas.getBoundingClientRect().bottom + window.scrollY;
    scroll = reduced.matches ? 0 : Math.min(1, Math.max(0, window.scrollY / Math.max(1, bottom)));
    ctx.drawImage(sky, 0, 0);
    if (!lastTheme) {
      const x = Math.round(28 * scroll), y = Math.round(h * .24 * scroll);
      ctx.drawImage(stars, x, y);
      if (y) ctx.drawImage(stars, x, y - horizon);
      ctx.drawImage(orb, 0, 0);
    } else {
      ctx.drawImage(orb, Math.round(orbitX * scroll), Math.round(h * .4 * scroll));
    }
    ctx.drawImage(clouds, Math.round(37 * scroll), Math.round(h * .12 * scroll));
    ctx.drawImage(city, 0, 0);
    paintLights();
    ctx.drawImage(trees, 0, h - trees.height);
    paintTrain();
  }

  let inView = !('IntersectionObserver' in window), timer, lightTimer, frame, start, last, scrollFrame;
  function step(now) {
    const t = Math.min(1, (now - start) / 6500);
    if (now - last >= 1000 / 24 || t === 1) {
      travel = t === 1 ? 0 : t;
      paintTrain();
      last = now;
    }
    if (t < 1) frame = requestAnimationFrame(step);
    else schedule();
  }
  function schedule() {
    clearTimeout(timer);
    clearInterval(lightTimer);
    cancelAnimationFrame(frame);
    cancelAnimationFrame(scrollFrame);
    scrollFrame = 0;
    if (railY === undefined) return;
    if (reduced.matches) travel = 0;
    paintScene();
    if (document.hidden || !inView || reduced.matches) return;
    if (lights.length) lightTimer = setInterval(paintLights, 125);
    timer = setTimeout(() => {
      last = performance.now();
      start = last - travel * 6500;
      frame = requestAnimationFrame(step);
    }, travel ? 0 : 12000);
  }
  function refresh() {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const small = compact.matches || document.body.classList.contains('mobile-page');
    const day = document.documentElement.dataset.theme === 'light';
    const w = small ? 248 : Math.max(355, Math.round(210 * canvas.clientWidth / canvas.clientHeight));
    const h = small ? 133 : 210;
    if (w === canvas.width && h === canvas.height && lastTheme === day) return;
    lastTheme = day;
    drawCity(w, h, small, day);
    schedule();
  }
  refresh();
  window.addEventListener('scroll', () => {
    if (scrollFrame || document.hidden || !inView || reduced.matches || railY === undefined) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      paintScene();
    });
  }, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(refresh).observe(canvas);
  else window.addEventListener('resize', refresh);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      schedule();
    }).observe(canvas);
  }
  compact.addEventListener('change', refresh);
  reduced.addEventListener('change', schedule);
  document.addEventListener('home-theme-change', refresh);
  document.addEventListener('visibilitychange', schedule);
})();
