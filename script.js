const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const card = document.getElementById('bc');
const flip = document.getElementById('flip');
const [front, back] = card.querySelectorAll('.bc__face');
flip.addEventListener('click', () => {
  const on = card.classList.toggle('is-flipped');
  flip.setAttribute('aria-pressed', on);
  front.inert = on;
  back.inert = !on;
});

if (!calm && matchMedia('(hover: hover)').matches) {
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 12}deg`);
    card.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 12}deg`);
  });
  card.addEventListener('pointerleave', () => {
    card.style.removeProperty('--rx');
    card.style.removeProperty('--ry');
  });
}

if (!calm && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('js');
  const reveal = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('in');
      reveal.unobserve(target);
    }
  }, { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.reveal').forEach((el) => reveal.observe(el));

  const count = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      count.unobserve(target);
      const end = Number(target.dataset.count);
      let start;
      const step = (t) => {
        start ??= t;
        const p = Math.min((t - start) / 1200, 1);
        target.textContent = Math.round(end * (1 - (1 - p) ** 3));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  });
  document.querySelectorAll('[data-count]').forEach((el) => count.observe(el));

  const line = document.querySelector('.timeline');
  const grow = () => {
    const r = line.getBoundingClientRect();
    line.style.setProperty('--grow', Math.max(0, Math.min(1, (innerHeight * 0.7 - r.top) / r.height)));
  };
  addEventListener('scroll', grow, { passive: true });
  grow();
}
