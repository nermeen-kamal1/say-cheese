// Say Cheese — interactive menu (renders from menu-data.js)
// Photos chosen on the admin page live in content.json; wait briefly for it, then draw.
Promise.race([
  window.SC_CONTENT || Promise.resolve(null),
  new Promise(function (r) { setTimeout(r, 2000, null); })
]).then(function (content) {
  var MENU = window.SC_MENU || [];
  var PHOTOS = (content && content.photos) || {};
  var WA = 'https://wa.me/201043466057';
  var ROOT = '../', T = window.SC_T;
  var ingAr = window.SC_ING_AR || {};
  // spelling Arabic readers mix freely: أ/إ/آ = ا, ة = ه, ى = ي
  var norm = function (s) { return s.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064B-\u0652]/g, ''); };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  function imgUrl(img, w, h) {
    if (!img) return ROOT + 'img/logo.jpg';
    if (img.indexOf('u:') === 0) {
      return 'https://images.unsplash.com/photo-' + img.slice(2) + '?w=' + w + '&h=' + h + '&fit=crop&crop=entropy&auto=format&q=70';
    }
    // uploaded photos have a small version (name-s.jpg) for the list
    if (img.indexOf('img/uploads/') === 0 && w <= 260) img = img.replace(/\.jpg$/, '-s.jpg');
    return ROOT + img;
  }
  var TAG = { signature: T('⭐ Signature', '⭐ مميز'), spicy: T('🌶️ Spicy', '🌶️ حار'), share: T('🧀 To share', '🧀 للمشاركة'), kids: T('🧒 Kids', '🧒 أطفال') };
  function badges(tags) {
    return (tags || []).map(function (t) { return '<span class="badge-s badge-s--' + t + '">' + TAG[t] + '</span>'; }).join('');
  }
  function price(p) { return p + ' <small>' + T('EGP', 'جنيه') + '</small>'; }

  // index items
  var byId = {};
  MENU.forEach(function (cat) {
    cat.name = T(cat.en, cat.ar); cat.other = T(cat.ar, cat.en); cat.note = T(cat.note, cat.note_ar);
    cat.items.forEach(function (it) {
      it.cat = cat;
      if (Object.prototype.hasOwnProperty.call(PHOTOS, it.id)) it.img = PHOTOS[it.id];
      var ing = it.ing || [], arabic = ing.map(function (x) { return ingAr[x] || x; });
      it.search = norm([it.en, it.ar, it.desc, it.desc_ar, ing.join(' '), arabic.join(' '), cat.en, cat.ar].join(' '));
      it.name = T(it.en, it.ar); it.other = T(it.ar, it.en); it.desc = T(it.desc, it.desc_ar); it.ing = T(ing, arabic);
      byId[it.id] = it;
    });
  });

  // ---------- render ----------
  var cats = $('#cats'), sections = $('#sections');
  cats.innerHTML = MENU.map(function (c) {
    return '<a class="cat" href="#' + c.id + '" data-cat="' + c.id + '">' + esc(c.name) + '</a>';
  }).join('');

  sections.innerHTML = MENU.map(function (c) {
    var small = c.compact;
    return '<section class="msec" id="' + c.id + '" data-cat="' + c.id + '">' +
      '<div class="msec__head"><h2>' + esc(c.name) + ' <span lang="' + T('ar', 'en') + '">' + esc(c.other) + '</span></h2>' +
      (c.note ? '<p class="msec__note">' + esc(c.note) + '</p>' : '') + '</div>' +
      '<div class="grid' + (small ? ' grid--compact' : '') + '">' +
      c.items.map(function (it) {
        var w = small ? 160 : 260;
        return '<button type="button" class="item" data-id="' + it.id + '">' +
          '<span class="item__txt">' +
            '<span class="item__name">' + esc(it.name) + '</span>' +
            '<span class="item__ar" lang="' + T('ar', 'en') + '">' + esc(it.other) + '</span>' +
            '<span class="item__desc">' + esc(it.desc) + '</span>' +
            '<span class="item__foot"><span class="item__price">' + price(it.price) + '</span>' + badges(it.tags) + '</span>' +
          '</span>' +
          '<span class="item__img"><img loading="lazy" decoding="async" alt="' + esc(it.name) + '" src="' + imgUrl(it.img, w, w) + '">' +
          '<span class="item__add" aria-hidden="true"><svg><use href="#i-plus"/></svg></span></span>' +
        '</button>';
      }).join('') +
      '</div></section>';
  }).join('');

  // most loved: signature dishes first, then a few favourites
  var lovedIds = [];
  MENU.forEach(function (c) { c.items.forEach(function (it) { if ((it.tags || []).indexOf('signature') > -1) lovedIds.push(it.id); }); });
  ['friends-combo', 'cowboy', 'cheddar-fries', 'shrimp-pasta'].forEach(function (id) { if (byId[id] && lovedIds.indexOf(id) < 0) lovedIds.push(id); });
  $('#loved-track').innerHTML = lovedIds.map(function (id) {
    var it = byId[id];
    return '<button type="button" class="lcard" data-id="' + id + '">' +
      '<img loading="lazy" alt="' + esc(it.name) + '" src="' + imgUrl(it.img, 520, 650) + '">' +
      '<span class="lcard__txt"><b>' + esc(it.name) + '</b><span class="lcard__price">' + price(it.price) + '</span></span></button>';
  }).join('');

  // image fade-in
  document.querySelectorAll('.item__img img').forEach(function (img) {
    var done = function () { img.classList.add('is-loaded'); img.parentNode.classList.add('is-done'); };
    if (img.complete && img.naturalWidth) done(); else { img.addEventListener('load', done); img.addEventListener('error', done); }
  });

  // ---------- active category (scrollspy) ----------
  var catLinks = cats.querySelectorAll('.cat');
  function setActive(id) {
    catLinks.forEach(function (a) {
      var on = a.dataset.cat === id;
      if (on && !a.classList.contains('is-active')) {
        a.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
      }
      a.classList.toggle('is-active', on);
    });
  }
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) setActive(e.target.id); });
  }, { rootMargin: '-35% 0px -60% 0px' });
  document.querySelectorAll('.msec').forEach(function (s) { spy.observe(s); });
  if (MENU[0]) catLinks[0].classList.add('is-active');
  cats.addEventListener('click', function (e) {
    var a = e.target.closest('.cat'); if (!a) return;
    e.preventDefault();
    var sec = document.getElementById(a.dataset.cat);
    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActive(a.dataset.cat);
  });

  // ---------- search + filters ----------
  var q = $('#q'), qClear = $('#q-clear'), empty = $('#empty'), loved = $('#loved');
  var active = null;
  function apply() {
    var term = norm(q.value.trim());
    qClear.hidden = !term;
    var any = false;
    MENU.forEach(function (c) {
      var shown = 0;
      c.items.forEach(function (it) {
        var ok = (!term || it.search.indexOf(term) > -1) &&
          (!active || (active === 'under100' ? it.price < 100 : (it.tags || []).indexOf(active) > -1));
        var el = sections.querySelector('.item[data-id="' + it.id + '"]');
        el.hidden = !ok;
        if (ok) shown++;
      });
      document.getElementById(c.id).hidden = !shown;
      cats.querySelector('[data-cat="' + c.id + '"]').hidden = !shown;
      if (shown) any = true;
    });
    loved.hidden = !!(term || active);
    empty.hidden = any;
    if (!any) empty.querySelector('span').textContent = q.value.trim() || (active ? T('this filter', 'التصفية دي') : '');
  }
  q.addEventListener('input', apply);
  qClear.addEventListener('click', function () { q.value = ''; apply(); q.focus(); });
  document.querySelectorAll('.fchip').forEach(function (b) {
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () {
      active = active === b.dataset.filter ? null : b.dataset.filter;
      document.querySelectorAll('.fchip').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.filter === active)); });
      apply();
      var first = sections.querySelector('.msec:not([hidden])');
      if (active && first) first.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // ---------- detail sheet ----------
  var sheet = $('#sheet'), current = null;
  function openDish(id, push) {
    var it = byId[id]; if (!it) return;
    current = it;
    $('#s-img').src = imgUrl(it.img, 900, 620);
    $('#s-img').alt = it.name;
    $('#s-tags').innerHTML = badges(it.tags);
    $('#s-name').textContent = it.name;
    $('#s-ar').textContent = it.other; $('#s-ar').lang = T('ar', 'en');
    $('#s-price').innerHTML = price(it.price);
    $('#s-desc').textContent = it.desc;
    var ing = it.ing || [];
    $('#s-ing-wrap').hidden = !ing.length;
    $('#s-ing').innerHTML = ing.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    $('#s-note').textContent = it.cat.note || '';
    $('#s-order').href = WA + '?text=' + encodeURIComponent(T('Hi Say Cheese! 🧀 I\'d like to order: ', 'أهلاً ساي تشيز! 🧀 عايز أطلب: ') + it.name + ' (' + it.price + T(' EGP)', ' جنيه)'));
    sheet.classList.remove('is-closing');
    if (!sheet.open) sheet.showModal();
    $('.sheet__card', sheet).scrollTop = 0;
    if (push !== false) history.pushState({ dish: id }, '', '#dish-' + id);
  }
  function closeDish(fromHistory) {
    if (!sheet.open) return;
    sheet.classList.add('is-closing');
    setTimeout(function () { sheet.close(); sheet.classList.remove('is-closing'); }, 220);
    if (!fromHistory && history.state && history.state.dish) history.back();
  }
  document.addEventListener('click', function (e) {
    var card = e.target.closest('[data-id]');
    if (card) { openDish(card.dataset.id); return; }
    if (e.target.closest('[data-close]') || e.target === sheet) closeDish();
  });
  sheet.addEventListener('cancel', function (e) { e.preventDefault(); closeDish(); });
  window.addEventListener('popstate', function () {
    var m = location.hash.match(/^#dish-(.+)$/);
    if (m) openDish(m[1], false); else closeDish(true);
  });

  // swipe down to close (mobile)
  var startY = null, card = $('.sheet__card', sheet);
  card.addEventListener('touchstart', function (e) { startY = card.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
  card.addEventListener('touchmove', function (e) {
    if (startY === null) return;
    var dy = e.touches[0].clientY - startY;
    if (dy > 0) card.style.transform = 'translateY(' + dy + 'px)';
  }, { passive: true });
  card.addEventListener('touchend', function (e) {
    if (startY === null) return;
    var dy = e.changedTouches[0].clientY - startY;
    card.style.transform = '';
    startY = null;
    if (dy > 110) closeDish();
  });

  // share
  var toast = $('#toast'), tt;
  function say(msg) { toast.textContent = msg; toast.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove('is-on'); }, 2000); }
  $('#s-share').addEventListener('click', function () {
    if (!current) return;
    var url = location.href.split('#')[0] + '#dish-' + current.id;
    var data = { title: current.name + T(' · Say Cheese', ' · ساي تشيز'), text: current.name + ' – ' + current.price + T(' EGP at Say Cheese 🧀', ' جنيه في ساي تشيز 🧀'), url: url };
    if (navigator.share) navigator.share(data).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { say(T('Link copied', 'تم نسخ الرابط')); });
  });

  // deep link on load (#dish-xyz or #category)
  var m = location.hash.match(/^#dish-(.+)$/);
  if (m && byId[m[1]]) {
    history.replaceState(null, '', location.pathname);
    openDish(m[1]);
  }
});
