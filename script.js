// Say Cheese — small progressive enhancements (page works without JS)
(function () {
  // reveal-on-scroll
  var els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (el, i) {
      el.style.transitionDelay = (i % 4) * 70 + 'ms';
      io.observe(el);
    });
  } else {
    els.forEach(function (el) { el.classList.add('is-in'); });
  }

  // sticky dock appears once the hero's menu button scrolls away
  var dock = document.querySelector('.dock');
  var heroCta = document.querySelector('.hero__cta');
  if (dock && heroCta && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      dock.classList.toggle('is-visible', !entries[0].isIntersecting);
    }).observe(heroCta);
  } else if (dock) {
    dock.classList.add('is-visible');
  }

  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
