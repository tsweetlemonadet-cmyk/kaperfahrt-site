// Looping clips play only while visible. On the Kaperfahrt page: pick a captain.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clips = document.querySelectorAll('[data-loop]');
  if (calm) clips.forEach(v => { v.controls = true; });
  else {
    const io = new IntersectionObserver(list => list.forEach(e => {
      if (e.isIntersecting) e.target.play().catch(() => { e.target.controls = true; }); else e.target.pause();
    }), { threshold: .25 });
    clips.forEach(v => io.observe(v));
  }
  const data = document.getElementById('captains');
  if (!data) return;
  const cast = JSON.parse(data.textContent);
  const who = k => document.querySelector(`[data-who="${k}"]`);
  const src = who('img').getAttribute('src').replace(/[^/]+$/, '');
  const buttons = [...document.querySelectorAll('.holes button')];
  buttons.forEach(b => b.addEventListener('click', () => {
    const c = cast[b.dataset.i];
    buttons.forEach(o => o.setAttribute('aria-pressed', String(o === b)));
    who('img').src = `${src}${c.id}-l.webp`;
    who('nick').textContent = c.nick;
    who('real').textContent = `${c.name}, aboard ${c.ship}`;
    who('traits').replaceChildren(...c.traits.map(t => Object.assign(document.createElement('li'), { textContent: /[.!?]$/.test(t) ? t : t + '.' })));
    if (innerWidth < 900) document.querySelector('.who').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }));
})();
