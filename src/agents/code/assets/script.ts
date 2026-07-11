/** Progressive-enhancement script: marks the document JS-enabled, then wires up
 *  the mobile nav, scroll-reveal, a parallax hero, a scroll-aware header, and the
 *  dynamic year. Everything degrades gracefully: with JS off the page is fully
 *  visible, and all motion is skipped when the user prefers reduced motion. */
export function buildScript(): string {
  return `(function () {
  var doc = document.documentElement;
  // Flag the document so CSS can enable enhancement-only styles (reveals, etc.).
  doc.classList.add('js');

  var reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Mobile nav toggle. The nav is hidden md:flex; on small screens we flip the
  // hidden class and drop it into a stacked panel below the header bar.
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.querySelector('.nav');
  var MOBILE_PANEL = ['absolute', 'left-0', 'right-0', 'top-full', 'flex-col',
    'bg-bg-default', 'border-b', 'border-neutral-200', 'p-5', 'gap-4', 'shadow-lg'];
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var opening = nav.classList.contains('hidden');
      nav.classList.toggle('hidden');
      // Only apply the stacked mobile panel styling on small viewports.
      if (window.matchMedia('(max-width: 767px)').matches) {
        MOBILE_PANEL.forEach(function (cls) { nav.classList.toggle(cls, opening); });
      }
      toggle.setAttribute('aria-expanded', String(opening));
    });
  }

  // Scroll-reveal: reveal elements as they enter the viewport, then unobserve.
  // Covers both single reveals ([data-reveal]) and staggered grids
  // ([data-reveal-group], whose children cascade in via CSS).
  var revealables = [].slice.call(
    document.querySelectorAll('[data-reveal], [data-reveal-group]'),
  );
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealables.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -10% 0px' });
    revealables.forEach(function (el) { io.observe(el); });
  }

  // Parallax hero: gently translate the media layer as the page scrolls.
  var heroMedia = document.querySelector('.hero .hero-media');
  var header = document.querySelector('.site-header');
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.pageYOffset || doc.scrollTop || 0;
      if (heroMedia && !reduceMotion) {
        heroMedia.style.transform = 'translate3d(0,' + (y * 0.25) + 'px,0)';
      }
      if (header) {
        header.classList.toggle('scrolled', y > 8);
      }
      ticking = false;
    });
  }
  if (heroMedia || header) {
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Dynamic year.
  var year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());
})();
`;
}
