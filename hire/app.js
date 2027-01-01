(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const filters = [...document.querySelectorAll('[data-filter]')];
  const projects = [...document.querySelectorAll('[data-kind]')];
  const applyProjectFilter = selected => {
    filters.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.filter === selected)));
    const visible = projects.filter(project =>
      selected === 'all' || project.dataset.kind.split(/\\s+/).includes(selected)
    );
    projects.forEach(project => { project.hidden = !visible.includes(project); });
    $('result-count').textContent = `${visible.length} PROJECT${visible.length === 1 ? '' : 'S'}`;
  };
  for (const filter of filters) {
    filter.addEventListener('click', () => applyProjectFilter(filter.dataset.filter));
  }
  const requestedFilter = location.hash.slice(1);
  if (filters.some(btn => btn.dataset.filter === requestedFilter)) applyProjectFilter(requestedFilter);
  $('copy-summary')?.addEventListener('click', async () => {
    const summary = 'Alberth Farrell Hartimin — independent web developer and student. Portfolio: https://alberth-portfolio-one.vercel.app/hire/ | GitHub: https://github.com/farrellalberth-hue/alberth | Review the JavaScript Transaction Lab, automated tests, business-app prototype and AI workflow project notes. Open to junior developer and internship opportunities.';
    try {
      await navigator.clipboard.writeText(summary);
      $('copy-message').textContent = 'Candidate summary copied.';
    } catch {
      $('copy-message').textContent = 'Clipboard unavailable here. Use the page URL to share the portfolio.';
    }
  });
})();

/* Motion is optional; the original portfolio behavior works without it. */
(() => {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const precise = window.matchMedia('(hover: hover) and (pointer: fine)');
  const cards = Array.from(document.querySelectorAll('.project'));
  const hero = document.querySelector('.hero');
  const heroBg = document.querySelector('.hero-bg');
  const meter = document.querySelector('.scroll-meter');
  let frame = 0;
  const reset = card => ['--rx','--ry','--mx','--my'].forEach(key => card.style.removeProperty(key));
  const canTilt = () => !reduced.matches && precise.matches;
  const sync = () => {
    document.documentElement.classList.toggle('motion-ready', !reduced.matches);
    if (!canTilt()) {
      cards.forEach(reset);
      heroBg?.style.removeProperty('--hero-x');
      heroBg?.style.removeProperty('--hero-y');
    }
  };
  sync();
  reduced.addEventListener?.('change', sync);
  precise.addEventListener?.('change', sync);
  cards.forEach(card => {
    card.addEventListener('pointermove', event => {
      if (!canTilt() || event.pointerType !== 'mouse' || card.matches(':focus-within')) return;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      card.style.setProperty('--rx', ((.5 - y) * 7).toFixed(2) + 'deg');
      card.style.setProperty('--ry', ((x - .5) * 8).toFixed(2) + 'deg');
      card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    }, {passive: true});
    card.addEventListener('pointerleave', () => reset(card));
    card.addEventListener('focusin', () => reset(card));
  });
  hero?.addEventListener('pointermove', event => {
    if (!canTilt() || event.pointerType !== 'mouse' || !heroBg) return;
    const rect = hero.getBoundingClientRect();
    heroBg.style.setProperty('--hero-x', ((event.clientX - rect.left) / rect.width - .5) * 24 + 'px');
    heroBg.style.setProperty('--hero-y', ((event.clientY - rect.top) / rect.height - .5) * 18 + 'px');
  }, {passive: true});
  hero?.addEventListener('pointerleave', () => {
    heroBg?.style.removeProperty('--hero-x');
    heroBg?.style.removeProperty('--hero-y');
  });
  const updateProgress = () => {
    frame = 0;
    if (!meter) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    meter.style.transform = 'scaleX(' + (max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0) + ')';
  };
  const requestProgress = () => { if (!frame) frame = requestAnimationFrame(updateProgress); };
  window.addEventListener('scroll', requestProgress, {passive: true});
  window.addEventListener('resize', requestProgress, {passive: true});
  requestProgress();
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting || entry.target.hidden) return;
        if (!reduced.matches) entry.target.classList.add('reveal-now');
        observer.unobserve(entry.target);
      });
    }, {threshold: .12});
    document.querySelectorAll('.section-top, .role-console, .project, .evidence-grid, .proof-band, .about-columns, .closing').forEach(node => observer.observe(node));
  }
  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    cards.forEach(reset);
    requestProgress();
  }));
})();
