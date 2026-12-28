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

  var T = window.SC_T;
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
      var title = T(o.title, o.title_ar), desc = T(o.desc, o.desc_ar), label = T(o.label, o.label_ar), img = T(o.img, o.img_ar);
      var href = 'https://wa.me/201043466057?text=' + encodeURIComponent(T("Hi Say Cheese! I'd like to order: ", 'أهلاً ساي تشيز! عايز أطلب: ') + title + '.');
      return '<article class="offer' + (o.highlight ? ' offer--feature' : '') + '">' +
        (img ? '<img class="offer__img" loading="lazy" alt="" src="' + esc(img) + '">' : '') +
        (label ? '<span dir="auto" class="tag' + (o.highlight ? '' : ' tag--soft') + '">' + esc(label) + '</span>' : '') +
        '<h3 dir="auto">' + esc(title) + '</h3>' + (desc ? '<p dir="auto">' + esc(desc) + '</p>' : '') +
        '<div class="offer__foot">' +
        (o.price ? '<span class="price' + (o.highlight ? ' price--big' : '') + '">' + (o.from ? T('from ', 'من ') : '') + esc(o.price) + ' <small>' + T('EGP', 'جنيه') + '</small>' + (o.was > o.price ? ' <s aria-label="' + T('instead of ', 'بدلاً من ') + esc(o.was) + '">' + esc(o.was) + '</s>' : '') + '</span>' : '<span></span>') +
        '<a class="btn btn--dark btn--sm" href="' + esc(href) + '" target="_blank" rel="noopener">' + T('Order', 'اطلب') + '</a></div></article>';
    }).join('');
    document.getElementById('offers').hidden = document.getElementById('offers-link').hidden = !offers.length;
  }).catch(function () {});
})();
