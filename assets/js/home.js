// The evening line at the bottom of the homepage, and the studio clip.
(() => {
  const bar = document.querySelector('[data-evening]');
  const scenes = [...document.querySelectorAll('[data-scene]')];
  const after = document.querySelector('[data-after-worlds]');
  const links = [...bar.querySelectorAll('a')];
  const disc = [[255, 194, 74], [214, 255, 196], [255, 214, 170]];
  let queued = false;
  const update = () => {
    queued = false;
    const vh = innerHeight;
    const p = Math.max(0, Math.min(2, -scenes[0].getBoundingClientRect().top / scenes[0].offsetHeight));
    const i = Math.min(1, Math.floor(p)), f = p - i;
    bar.style.setProperty('--p', p / 3 + .02);
    bar.style.setProperty('--disc', `rgb(${disc[i].map((v, k) => Math.round(v + (disc[i + 1][k] - v) * f))})`);
    links.forEach((a, k) => k === Math.round(p) ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    bar.classList.toggle('gone', after.getBoundingClientRect().top < vh * .86);
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  update();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const seen = new IntersectionObserver(list => list.forEach(e => {
    if (e.isIntersecting) { e.target.play().catch(() => {}); seen.unobserve(e.target); }
  }), { threshold: .5 });
  document.querySelectorAll('[data-play-once]').forEach(v => seen.observe(v));
})();
