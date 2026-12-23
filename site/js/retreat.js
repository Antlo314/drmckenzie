/* ============================================================
   Cape Town retreat · scroll choreography
   One passive scroll listener feeds one animation frame. Everything
   is readable without this file; with reduced motion it only runs
   the countdown and the meeting list.
   ============================================================ */
(() => {
  'use strict';
  const cape = document.querySelector('.cape');
  if (!cape) return;
  const $ = (s, el = cape) => el.querySelector(s);
  const $$ = (s, el = cape) => [...el.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = v => Math.min(1, Math.max(0, v));

  // ------------------------------------------------ interest meetings
  // A meeting drops off once it's over and the next one lights up. After the
  // last one the block goes away and the flyer without dates takes over.
  {
    const block = $('#interest-meetings'), rows = $$('[data-end]', block), now = Date.now();
    rows.forEach(r => { r.hidden = now > Date.parse(r.dataset.end); });
    const next = rows.find(r => !r.hidden);
    if (next) {
      const day = t => Date.parse(new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }));
      const start = Date.parse(next.dataset.start), n = Math.round((day(start) - day(now)) / 864e5);
      const tag = document.createElement('b');
      tag.textContent = now >= start ? 'Happening now' : 'Next meeting: ' + (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);
      next.classList.add('ct-next');
      next.append(tag);
    } else {
      block.hidden = true;
      const src = '/assets/img/retreat-2027-flyer.webp', img = $('.ct-flyer img');
      img.src = src; img.parentElement.href = src;
      img.alt = 'Mind Your Mind International Mental Wellness Retreat flyer: Cape Town, South Africa, October 9 to 18, 2027';
    }
  }

  // ------------------------------------------------ countdown to departure
  {
    const box = $('.ct-count'), leave = Date.parse(box.dataset.depart);
    const cells = Object.fromEntries($$('[data-u]', box).map(b => [b.dataset.u, b]));
    const tick = () => {
      const s = Math.floor((leave - Date.now()) / 1000);
      box.hidden = s <= 0;
      if (s <= 0) return clearInterval(timer);
      const v = { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 };
      for (const k in v) {
        const b = cells[k], t = String(v[k]);
        if (b.textContent === t) continue;
        b.textContent = t;
        if (!reduced) { b.classList.remove('tick'); void b.offsetWidth; b.classList.add('tick'); }
      }
    };
    const timer = setInterval(tick, 1000);
    tick();
  }

  // ------------------------------------------------ trip video, when there is one
  {
    const film = $('.ct-film'), src = film.dataset.video, play = $('.ct-play', film);
    if (src) {
      play.hidden = false;
      play.onclick = () => {
        const v = document.createElement('video');
        Object.assign(v, { src, controls: true, playsInline: true, autoplay: true });
        film.prepend(v);
        film.classList.add('playing');
        v.play().catch(() => {});
        v.onended = () => { film.classList.remove('playing'); v.remove(); };
      };
    }
  }

  if (reduced) { $$('.ct-kem, .ct-flyer').forEach(e => e.classList.add('in')); placeJet(1); return; }
  document.documentElement.classList.add('js-ct');

  // ------------------------------------------------ split headings into words
  const wrap = (node, ctx, letters) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === 1) { wrap(child, ctx, letters); continue; }
      const frag = document.createDocumentFragment();
      for (const part of child.textContent.split(letters ? '' : /(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) { frag.append(' '); continue; }
        const o = document.createElement('span'), i = document.createElement('i');
        o.className = 'w'; i.textContent = part; i.style.setProperty('--n', ctx.n++);
        o.append(i); frag.append(o);
      }
      child.replaceWith(frag);
    }
  };
  const split = [...document.querySelectorAll('[data-split], [data-roll]')];
  split.forEach(el => {
    const roll = 'roll' in el.dataset;
    if (roll) { el.setAttribute('role', 'img'); el.setAttribute('aria-label', el.textContent); }
    wrap(el, { n: 0 }, roll);
  });
  const scrub = $('[data-scrub]');
  scrub.innerHTML = scrub.textContent.split(' ').map(w => `<span>${w}</span>`).join(' ');
  const words = [...scrub.children];

  // ------------------------------------------------ one-time entrances
  $$('.ct-tickets li:not([hidden]), .ct-icons li, .ct-incl li').forEach(li => {
    li.style.setProperty('--n', [...li.parentElement.children].filter(x => !x.hidden).indexOf(li));
  });
  const enter = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); enter.unobserve(e.target); }
  }), { threshold: .18, rootMargin: '0px 0px -8% 0px' });
  const entering = [...split, ...$$('.ct-film, .ct-tickets, .ct-icons, .ct-incl, .ct-close')];
  entering.forEach(el => enter.observe(el));
  // a page opened in a background tab must not stay blank
  const rescue = () => entering.forEach(el => { const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('in'); });
  setTimeout(rescue, 2500);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(rescue, 600); });

  // ------------------------------------------------ scroll-linked scenes
  const hero = $('.ct-hero'), top = $('.ct-hero-top'), more = $('[data-more]'), lis = $$('.ct-more-words li'), sun = $('.ct-sun');
  const flight = $('[data-flight]'), dates = $('[data-dates]'), dateLis = $$('li', dates), host = $('.ct-host'), bar = $('.ct-bar');
  const pinned = (b, y) => (y - b.top) / Math.max(1, b.h - innerHeight);               // 0..1 while stuck
  const through = (b, y, from, to) => (y + innerHeight * from - b.top) / (b.h + innerHeight * (from - to));
  const scenes = [
    [hero, (b, y) => {
      const p = clamp(y / b.h);
      window.__cape?.set(p);
      top.style.transform = `translateY(${(p * 90).toFixed(1)}px)`;
      top.style.opacity = (1 - clamp((p - .35) / .35)).toFixed(3);
    }],
    [scrub, (b, y) => {
      const n = through(b, y, .86, .42) * words.length;
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    }],
    [more, (b, y) => {
      const p = clamp(pinned(b, y)), at = Math.min(lis.length - 1, Math.floor(p / .70 * lis.length));
      lis.forEach((li, i) => { li.classList.toggle('on', i === at && p < .74); li.classList.toggle('off', i < at || p >= .74); });
      more.style.setProperty('--draw', clamp(through(b, y, 1, 1) * 1.5).toFixed(4));
      const s = clamp((p - .66) / .2);
      sun.style.transform = `scale(${(s * s * 2.4).toFixed(4)})`;
      more.classList.toggle('done', p > .8);
    }],
    [flight, (b, y) => { const p = clamp(through(b, y, .85, .25)); flight.style.setProperty('--fly', p.toFixed(4)); placeJet(p); }],
    [dates, (b, y) => {
      const p = clamp(through(b, y, .82, .55));
      dates.style.setProperty('--p', p.toFixed(4));
      dateLis.forEach((li, i) => li.classList.toggle('on', p > i / dateLis.length + .02));
    }],
    [host, (b, y) => host.style.setProperty('--draw', clamp(through(b, y, .8, .35) * 1.3).toFixed(4))],
  ].map(([el, fn]) => ({ el, fn, b: { top: 0, h: 1 } }));
  const capeBox = { top: 0, h: 1 };

  function measure() {
    const y = scrollY, box = (el, b) => { const r = el.getBoundingClientRect(); b.top = r.top + y; b.h = r.height; };
    scenes.forEach(s => box(s.el, s.b));
    box(cape, capeBox);
    queue();
  }
  let queued = false;
  function queue() { if (!queued) { queued = true; requestAnimationFrame(run); } }
  function run() {
    queued = false;
    const y = scrollY, vh = innerHeight;
    for (const s of scenes) if (s.b.top < y + vh * 1.4 && s.b.top + s.b.h > y - vh * .4) s.fn(s.b, y);
    window.__glRest = y >= capeBox.top && y + vh <= capeBox.top + capeBox.h;
    const end = capeBox.top + capeBox.h;
    bar.classList.toggle('up', y > scenes[0].b.h * .8 && y + vh < end - vh * .75);
  }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', measure, { passive: true });
  new ResizeObserver(measure).observe(document.body);
  measure();

  // ------------------------------------------------ flyer leans toward the pointer
  const flyer = $('.ct-flyer');
  if (matchMedia('(pointer: fine)').matches) {
    flyer.addEventListener('pointermove', e => {
      const r = flyer.getBoundingClientRect();
      flyer.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 16 + 'deg');
      flyer.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 12 + 'deg');
    });
    flyer.addEventListener('pointerleave', () => { flyer.style.setProperty('--rx', '0deg'); flyer.style.setProperty('--ry', '0deg'); });
  }

  function placeJet(p) {
    const route = $('.ct-route'), jet = $('.ct-jet'), len = placeJet.len ||= route.getTotalLength();
    const a = route.getPointAtLength(len * p), c = route.getPointAtLength(Math.min(len, len * p + 2)), d = route.getPointAtLength(Math.max(0, len * p - 2));
    jet.setAttribute('transform', `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${(Math.atan2(c.y - d.y, c.x - d.x) * 57.2958).toFixed(1)}) scale(1.5)`);
  }
})();
