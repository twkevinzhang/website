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

const track = document.getElementById('track');
const slides = [...track.children];
const prev = document.getElementById('prev');
const next = document.getElementById('next');
const current = () => Math.round(track.scrollLeft / track.clientWidth);
const go = (i) => track.scrollTo({ left: i * track.clientWidth, behavior: calm ? 'auto' : 'smooth' });
const dots = slides.map((slide, i) => {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.setAttribute('aria-label', slide.getAttribute('aria-label'));
  dot.addEventListener('click', () => go(i));
  document.getElementById('dots').append(dot);
  return dot;
});
const sync = () => {
  const now = current();
  dots.forEach((d, i) => d.setAttribute('aria-current', i === now));
  slides.forEach((s, i) => { s.inert = i !== now; });
  prev.disabled = now === 0;
  next.disabled = now === slides.length - 1;
};
prev.addEventListener('click', () => go(current() - 1));
next.addEventListener('click', () => go(current() + 1));
track.addEventListener('keydown', (e) => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!step) return;
  e.preventDefault();
  go(current() + step);
});
track.addEventListener('scroll', sync, { passive: true });
sync();

const deck = track.closest('.deck');
const full = document.getElementById('full');
const setFull = (on) => {
  const now = current();
  deck.classList.toggle('is-full', on);
  full.setAttribute('aria-pressed', on);
  full.textContent = on ? '離開全螢幕' : '全螢幕';
  requestAnimationFrame(() => track.scrollTo({ left: now * track.clientWidth, behavior: 'auto' }));
  if (on) track.focus({ preventScroll: true });
};
full.addEventListener('click', () => {
  const on = !deck.classList.contains('is-full');
  setFull(on);
  if (on) deck.requestFullscreen?.().catch(() => {});
  else if (document.fullscreenElement) document.exitFullscreen();
});
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && deck.classList.contains('is-full')) setFull(false);
});
// arrows and presenter remotes work anywhere while presenting
addEventListener('keydown', (e) => {
  if (!deck.classList.contains('is-full')) return;
  if (e.key === 'Escape') return full.click();
  const step = { ArrowLeft: -1, PageUp: -1, ArrowRight: 1, PageDown: 1 }[e.key];
  if (!step || e.defaultPrevented) return;
  e.preventDefault();
  go(current() + step);
});
