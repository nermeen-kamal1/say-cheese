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

  // special offers and dish photos, both managed on the admin page (content.json)
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  fetch('content.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (c) {
    if (!c) return;
    document.querySelectorAll('[data-photo]').forEach(function (img) {
      var p = (c.photos || {})[img.dataset.photo];
      if (p) img.src = p;
    });
    var offers = (c.offers || []).filter(function (o) { return o.visible !== false; });
    document.getElementById('offers-list').innerHTML = offers.map(function (o) {
      var href = 'https://wa.me/201043466057?text=' + encodeURIComponent("Hi Say Cheese! I'd like to order: " + o.title + '.');
      return '<article class="offer' + (o.highlight ? ' offer--feature' : '') + '">' +
        (o.img ? '<img class="offer__img" loading="lazy" alt="" src="' + esc(o.img) + '">' : '') +
        (o.label ? '<span dir="auto" class="tag' + (o.highlight ? '' : ' tag--soft') + '">' + esc(o.label) + '</span>' : '') +
        '<h3 dir="auto">' + esc(o.title) + '</h3>' + (o.desc ? '<p dir="auto">' + esc(o.desc) + '</p>' : '') +
        '<div class="offer__foot">' +
        (o.price ? '<span class="price' + (o.highlight ? ' price--big' : '') + '">' + (o.from ? 'from ' : '') + esc(o.price) + ' <small>EGP</small>' + (o.was > o.price ? ' <s aria-label="instead of ' + esc(o.was) + '">' + esc(o.was) + '</s>' : '') + '</span>' : '<span></span>') +
        '<a class="btn btn--dark btn--sm" href="' + esc(href) + '" target="_blank" rel="noopener">Order</a></div></article>';
    }).join('');
    document.getElementById('offers').hidden = document.getElementById('offers-link').hidden = !offers.length;
  }).catch(function () {});
})();
