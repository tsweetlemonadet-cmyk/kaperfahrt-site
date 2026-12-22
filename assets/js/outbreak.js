/* A small browser toy on the illustrated Lower East Side map.
   Every dot is a person walking the streets. One click bites the first of them. */
(() => {
  // Street centre lines in map pixels (1600 x 900): x,y,x,y,...
  const WIDE = [[100,72,250,115,400,145,540,160,590,160,720,148,900,130,1000,125,1130,118,1205,98],[272,45,245,130,225,250,195,370,165,480,140,590,105,740],[725,150,705,260,680,380,655,500,625,640,600,830],[100,395,180,400,225,432,400,410,520,398,680,388,900,378,1000,372,1200,360,1290,352,1395,300,1470,298],[100,590,155,615,250,640,400,648,600,652,700,645,870,642,1000,620,1100,608,1140,595],[1390,305,1310,400,1240,470,1190,510,1150,560,1140,595],
  [870,642,800,692,750,742,680,793,620,833]];
  const NARROW = [[322,130,318,205,305,210,280,330,266,425],[355,232,343,412],[396,240,400,408],[407,245,472,402],[432,147,405,240],[310,210,400,245],
  [540,160,487,400],[610,160,598,250,587,395],[598,250,698,267],[525,225,598,248],[515,260,592,272],[505,300,690,332],
  [280,338,400,343],[198,376,275,385],[238,192,312,198],[450,60,440,148],[627,50,630,158],[700,50,675,152],
  [455,95,627,118],[103,285,215,305],[112,328,205,340],[100,110,240,160],[137,130,137,165,103,285,112,328],[160,518,350,555,440,575,500,588],
  [170,490,370,495],[395,412,390,430,355,555,340,645],[484,402,460,500,440,575,430,648],[277,543,272,640],[257,428,257,535],[307,424,307,492],
  [400,567,392,646],[537,455,510,530,495,648],[557,397,547,525,535,650],[515,445,668,450],[460,520,515,530],[518,545,645,560],
  [548,515,652,522],[385,465,468,478],[235,638,245,772],[300,645,320,790,330,833],[352,648,390,780,405,833],[455,650,485,750,505,830],
  [528,652,570,815],[245,772,430,735,612,717],[200,630,170,770],[108,745,235,815,330,820],[180,725,240,735],[615,712,700,685],
  [700,645,730,752],[755,645,778,712],[607,770,680,787],[645,564,760,545,910,525,1010,502,1100,480,1215,460],[765,384,752,545],[875,380,872,530],
  [655,517,752,532],[957,376,940,510,915,634],[995,374,997,505],[1035,372,1025,485,1045,614],[1090,367,1095,480,1115,604],[1185,362,1195,460,1208,492],
  [1028,430,1090,445,1262,430],[1130,475,1155,555],[965,515,987,622],[1035,560,1108,547],[632,600,715,595,830,582,925,570],[710,553,715,643],
  [825,538,828,640],[812,140,808,212],[845,137,823,280,815,382],[712,194,840,216,930,238],[950,127,925,240,905,378],[925,255,1000,278,1105,305,1245,345,1252,352],
  [990,126,997,240,990,372],[1060,122,1057,235,1040,372],[1137,118,1105,232],[1125,240,1110,366],[998,232,1105,235,1262,300],[698,306,825,335],
  [795,208,772,384],[823,305,912,320],[1232,178,1200,275],[1305,200,1295,235,1250,356],[1135,140,1305,200,1450,280,1465,298],[1218,222,1290,250,1392,298],
  [1375,238,1352,285],[1292,352,1318,392],[1252,356,1260,440,1245,466],[870,55,850,135],[965,55,955,127],[1065,55,1055,122],
  [1170,58,1150,116],[1010,85,1150,116],[790,55,775,142]];

  const root = document.querySelector('[data-outbreak]');
  if (!root) return;
  const [stain, canvas] = root.querySelectorAll('canvas'), ctx = canvas.getContext('2d');
  const q = name => root.querySelector('[data-' + name + ']');
  const clock = q('clock'), bitten = q('bitten'), left = q('left'), prompt = q('prompt'), said = q('said'), start = q('start');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const CELL = 4, W = 400, H = 225, SIZE = W * H;
  const STEPS = [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1];
  const WALK = 4.4, FLEE = 9.6, HUNT = 10.6, FALL = 1.5, SIGHT = 9;
  const HUMAN = 0, FALLEN = 1, ZOMBIE = 2;

  let view, street, cells, people, dead, gone, running, over, time, tick, scale, ratio, marks;
  const toHuman = new Uint16Array(SIZE), toDead = new Uint16Array(SIZE), queue = new Int32Array(SIZE);

  function layStreets() {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.scale(1 / CELL, 1 / CELL); g.lineJoin = g.lineCap = 'round';
    for (const [lines, width] of [[NARROW, 9], [WIDE, 17]]) {
      g.lineWidth = width; g.beginPath();
      for (const l of lines) for (let i = 0; i < l.length; i += 2) g[i ? 'lineTo' : 'moveTo'](l[i], l[i + 1]);
      g.stroke();
    }
    const alpha = g.getImageData(0, 0, W, H).data;
    street = new Uint8Array(SIZE); cells = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const px = x * CELL, py = y * CELL;
      if (alpha[(y * W + x) * 4 + 3] > 110 && px > view.x + 12 && px < view.x + view.w - 12 && py > view.y + 12) street[y * W + x] = 1;
    }
    // Keep only the connected network, so nobody is walled in and safe.
    let best = 0; const seen = new Uint8Array(SIZE);
    for (let s = 0; s < SIZE; s++) if (street[s] && !seen[s]) {
      const found = [s]; seen[s] = 1;
      for (let i = 0; i < found.length; i++) for (const d of STEPS) { const n = found[i] + d; if (street[n] && !seen[n]) { seen[n] = 1; found.push(n); } }
      if (found.length > best) { best = found.length; cells = found; }
    }
    street.fill(0); for (const c of cells) street[c] = 1;
  }

  function flood(field, wanted, limit) {
    field.fill(65535); let head = 0, tail = 0;
    for (const p of people) if (p.state === wanted && field[p.cell]) { field[p.cell] = 0; queue[tail++] = p.cell; }
    while (head < tail) {
      const c = queue[head++], d = field[c] + 1; if (d > limit) break;
      for (let i = 0; i < 8; i++) { const n = c + STEPS[i]; if (street[n] && field[n] > d) { field[n] = d; queue[tail++] = n; } }
    }
  }

  function reset() {
    const small = innerWidth < 700;
    view = small ? { x: 90, y: 22, w: 830, h: 830 } : { x: 0, y: 0, w: 1600, h: 900 };
    root.classList.toggle('near', small);
    if (!street || root.dataset.small !== String(small)) { root.dataset.small = String(small); layStreets(); }
    people = [];
    for (let i = 0, n = small ? 320 : 720; i < n; i++) {
      const cell = cells[Math.random() * cells.length | 0];
      people.push({ cell, x: cell % W, y: cell / W | 0, next: cell, dir: STEPS[Math.random() * 8 | 0], state: HUMAN, wait: 0, pace: .82 + Math.random() * .36, ox: Math.random() - .5, oy: Math.random() - .5 });
    }
    dead = 0; gone = false; running = false; over = false; time = 0; tick = 0; marks = [];
    toHuman.fill(65535); toDead.fill(65535);
    root.classList.remove('spreading', 'over');
    size(); report();
  }

  function size() {
    const box = canvas.getBoundingClientRect(); ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(box.width * ratio); canvas.height = Math.round(box.height * ratio);
    scale = canvas.width / view.w;
    stain.width = canvas.width >> 1; stain.height = canvas.height >> 1;
    for (const m of marks) blot(m);
    draw();
  }

  function blot(m) {
    const g = stain.getContext('2d'), s = scale / 2, x = (m[0] - view.x) * s, y = (m[1] - view.y) * s, r = m[2] * s;
    const f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, 'rgba(96,214,84,.26)'); f.addColorStop(.5, 'rgba(96,214,84,.15)'); f.addColorStop(1, 'rgba(96,214,84,0)');
    g.fillStyle = f; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  function bite(p) {
    p.state = FALLEN; p.wait = FALL; dead++;
    const m = [(p.x + .5) * CELL, (p.y + .5) * CELL, 34 + Math.random() * 40]; marks.push(m); blot(m);
  }

  function pick(p, field, away) {
    let choice = p.cell, best = field[p.cell], ties = 1;
    if (away && best === 65535) best = 0;
    for (let i = 0; i < 8; i++) {
      const n = p.cell + STEPS[i]; if (!street[n]) continue;
      const d = field[n];
      if (away ? d > best : d < best) { best = d; choice = n; ties = 1; }
      else if (d === best && choice !== p.cell && Math.random() * ++ties < 1) choice = n;
    }
    return choice;
  }
  function stroll(p) {
    if (street[p.cell + p.dir] && Math.random() < .93) return p.cell + p.dir;
    for (let k = 0; k < 12; k++) { const d = STEPS[Math.random() * 8 | 0]; if (street[p.cell + d] && (d !== -p.dir || k > 8)) { p.dir = d; return p.cell + d; } }
    return p.cell;
  }

  function step(dt) {
    if (running) {
      time += dt;
      if (tick % 4 === 0) flood(toHuman, HUMAN, 60000);
      if (tick % 4 === 2) flood(toDead, ZOMBIE, SIGHT);
    }
    tick++;
    // The later the night, the hungrier the horde: nobody is left to run in circles.
    const hunger = 1 + Math.min(.5, time / 120);
    let alive = 0;
    for (const p of people) {
      if (p.state === FALLEN) { p.wait -= dt; if (p.wait <= 0) { p.state = ZOMBIE; p.next = p.cell; } continue; }
      let speed;
      if (p.state === ZOMBIE) {
        speed = (running ? HUNT * hunger : WALK) * p.pace;
        if (p.wait > 0) { p.wait -= dt; continue; }
      } else { alive++; speed = running && toDead[p.cell] <= SIGHT ? FLEE * p.pace : WALK * p.pace; }
      let go = speed * dt;
      while (go > 0) {
        const tx = p.next % W, ty = p.next / W | 0, dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
        if (d > go) { p.x += dx / d * go; p.y += dy / d * go; break; }
        p.x = tx; p.y = ty; go -= d; p.cell = p.next;
        const n = p.state === ZOMBIE ? (running && toHuman[p.cell] < 60000 ? pick(p, toHuman, false) : stroll(p))
          : running && toDead[p.cell] <= SIGHT ? pick(p, toDead, true) : stroll(p);
        if (n === p.cell) break;
        p.next = n;
      }
    }
    if (!running) return;
    // Bites: look only at people standing next to a zombie's cell.
    const near = new Map();
    for (const p of people) if (p.state === ZOMBIE && p.wait <= 0) near.set(p.cell, p);
    for (const p of people) if (p.state === HUMAN) {
      let z = near.get(p.cell); for (let i = 0; !z && i < 8; i++) z = near.get(p.cell + STEPS[i]);
      if (z && z.wait <= 0) { bite(p); z.wait = .7; alive--; }
    }
    if (!alive && !over) { over = true; running = false; report(); root.classList.add('over'); prompt.textContent = 'Nobody left by ' + clockText() + '.'; said.textContent = prompt.textContent + ' All ' + people.length + ' people were bitten.'; start.textContent = 'Start over'; }
  }

  function draw() {
    const g = ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    const s = scale * CELL, ox = -view.x * scale, oy = -view.y * scale, r = Math.max(1.6 * ratio, 3.1 * scale);
    const dot = (p, k) => { const x = ox + (p.x + .5 + p.ox * .9) * s, y = oy + (p.y + .5 + p.oy * .9) * s; g.moveTo(x + r * k, y); g.arc(x, y, r * k, 0, 6.3); };
    const layer = (state, k, colour) => { g.fillStyle = colour; g.beginPath(); for (const p of people) if (p.state === state) dot(p, k); g.fill(); };
    layer(HUMAN, 1.55, 'rgba(255,236,200,.55)'); layer(HUMAN, 1, '#1d120a');
    layer(FALLEN, 1.5, '#6d1410');
    layer(ZOMBIE, 2.5, 'rgba(80,255,70,.28)'); layer(ZOMBIE, 1.7, '#0d2a0c'); layer(ZOMBIE, 1.2, '#8dff6b');
  }

  function clockText() {
    const m = 23 * 60 + 26 + Math.floor(time * 1.5), h = Math.floor(m / 60) % 24;
    return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' am' : ' pm');
  }
  function report() { clock.textContent = clockText(); bitten.textContent = dead; left.textContent = people.length - dead; }

  function begin(x, y) {
    if (running) return;
    if (over) { reset(); idle(); return; }
    let first = null, best = 1e9;
    for (const p of people) { const d = Math.hypot((p.x + .5) * CELL - x, (p.y + .5) * CELL - y); if (d < best) { best = d; first = p; } }
    running = true; time = 0; bite(first); first.wait = .9;
    root.classList.add('spreading'); prompt.textContent = 'It starts with one bite.'; said.textContent = 'The outbreak has started.'; start.textContent = 'Start over';
    report();
  }
  function idle() { prompt.textContent = 'Click a street. That is where it starts.'; start.textContent = 'Pick a street for me'; if (matchMedia('(pointer: coarse)').matches) prompt.textContent = 'Tap a street. That is where it starts.'; }

  canvas.addEventListener('click', e => {
    const b = canvas.getBoundingClientRect();
    begin(view.x + (e.clientX - b.left) / b.width * view.w, view.y + (e.clientY - b.top) / b.height * view.h);
  });
  start.addEventListener('click', () => {
    if (running || over) { reset(); idle(); return; }
    const c = cells[Math.random() * cells.length | 0]; begin((c % W) * CELL, (c / W | 0) * CELL);
  });

  reset(); idle(); root.classList.add('ready');
  let seen = false, last = 0, wide = innerWidth;
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) { last = performance.now(); requestAnimationFrame(frame); } }).observe(canvas);
  function frame(now) {
    if (!seen) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (running || !calm) { step(dt); if (tick % 6 === 0 && running) report(); draw(); }
    requestAnimationFrame(frame);
  }
  addEventListener('resize', () => { if (innerWidth === wide) return; wide = innerWidth; if ((innerWidth < 700) !== (root.dataset.small === 'true')) { street = null; reset(); idle(); } else size(); });
})();
