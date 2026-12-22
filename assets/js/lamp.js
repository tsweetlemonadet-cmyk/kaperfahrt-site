/* Endstation 04 at night: the pictures lie in the dark and a lantern follows the pointer.
   On touch screens the lantern sways across by itself. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const scenes = [...document.querySelectorAll('[data-lamp]')].map(el => {
    const s = getComputedStyle(el), x = parseFloat(s.getPropertyValue('--x')), y = parseFloat(s.getPropertyValue('--y'));
    return { el, x, y, homeX: x, homeY: y, toX: x, toY: y, held: false, seen: false };
  });
  document.documentElement.classList.add('lamplit');
  const watch = new IntersectionObserver(list => { for (const e of list) scenes.find(s => s.el === e.target).seen = e.isIntersecting; wake(); });
  for (const s of scenes) {
    watch.observe(s.el);
    s.el.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const b = s.el.querySelector('img').getBoundingClientRect();
      s.toX = (e.clientX - b.left) / b.width * 100; s.toY = (e.clientY - b.top) / b.height * 100; s.held = true;
    });
    s.el.addEventListener('pointerleave', () => { s.held = false; });
  }
  let running = false;
  function wake() { if (!running && scenes.some(s => s.seen)) { running = true; requestAnimationFrame(frame); } }
  function frame(now) {
    const t = now / 1000; running = false;
    for (const s of scenes) if (s.seen) {
      running = true;
      if (!s.held) { s.toX = s.homeX + Math.sin(t * .42) * 24; s.toY = s.homeY + Math.sin(t * .67 + 1) * 7; }
      const k = s.held ? .16 : .035;
      s.x += (s.toX - s.x) * k; s.y += (s.toY - s.y) * k;
      const flicker = 1 + .025 * Math.sin(t * 11) + .02 * Math.sin(t * 17.3 + 2) + .015 * Math.sin(t * 29);
      s.el.style.setProperty('--x', s.x.toFixed(2) + '%'); s.el.style.setProperty('--y', s.y.toFixed(2) + '%'); s.el.style.setProperty('--f', flicker.toFixed(3));
    }
    if (running) requestAnimationFrame(frame);
  }
})();
