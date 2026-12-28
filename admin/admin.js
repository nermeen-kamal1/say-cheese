// Say Cheese — admin page.
// Saves dish photos and special offers to content.json + img/uploads/ as one GitHub commit;
// GitHub Pages then rebuilds the site. The access key goes only to api.github.com.
(function () {
  'use strict';
  var OWNER = 'nermeen-kamal1', REPO = 'say-cheese', BRANCH = 'main';
  var API = 'https://api.github.com/repos/' + OWNER + '/' + REPO;
  var KEY = 'say-cheese-admin-key';
  var $ = function (s) { return document.querySelector(s); };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };

  var token = '', head = '';
  var saved = null;      // content.json as it is on GitHub
  var draft = null;      // what the user is editing
  var files = {};        // path -> { full: Blob, small: Blob|null, url } waiting to be published
  var busy = false, note = '';

  var MENU = window.SC_MENU || [], stock = {};
  MENU.forEach(function (c) { c.items.forEach(function (d) { stock[d.id] = d.img; }); });

  // ---------- GitHub ----------
  function api(path, opt) {
    opt = opt || {};
    var headers = { Authorization: 'Bearer ' + token, Accept: opt.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' };
    if (opt.body) headers['Content-Type'] = 'application/json';
    return fetch(API + path, { method: opt.method || 'GET', headers: headers, cache: 'no-store', body: opt.body && JSON.stringify(opt.body) })
      .catch(function () { throw new Error('No connection to GitHub. Check your internet and try again.'); })
      .then(function (r) {
        if (r.ok) return r.json();
        var e = new Error(
          r.status === 401 ? 'That access key is wrong or has expired. Create a new one and connect again.' :
          r.status === 403 || r.status === 404 ? 'This key can’t edit the website. Check that it covers say-cheese and that Contents is set to Read and write.' :
          'GitHub returned an error (' + r.status + '). Try again in a minute.');
        e.status = r.status;
        throw e;
      });
  }
  function readRemote() {
    return api('/git/ref/heads/' + BRANCH).then(function (ref) {
      var sha = ref.object.sha;
      return api('/contents/content.json?ref=' + sha, { raw: true }).then(function (c) {
        c.photos = c.photos || {}; c.offers = c.offers || [];
        return { sha: sha, content: c };
      });
    });
  }
  function addBlob(content, encoding) {
    return api('/git/blobs', { method: 'POST', body: { content: content, encoding: encoding } }).then(function (b) { return b.sha; });
  }
  function toBase64(blob) {
    return new Promise(function (ok, fail) {
      var r = new FileReader();
      r.onload = function () { ok(r.result.split(',')[1]); };
      r.onerror = fail;
      r.readAsDataURL(blob);
    });
  }

  // ---------- sign in ----------
  $('#token-link').href = 'https://github.com/settings/personal-access-tokens/new?name=Say+Cheese+admin&description=Edit+photos+and+offers&target_name=' + OWNER + '&expires_in=365&contents=write';
  function show(id) { ['loading', 'login', 'app'].forEach(function (x) { $('#' + x).hidden = x !== id; }); $('#signout').hidden = id !== 'app'; }
  function forget() { try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); } catch (e) {} token = ''; }
  function loginError(msg) { show('login'); $('#login-error').textContent = msg; $('#login-error').hidden = !msg; }
  function start() {
    return readRemote().then(function (r) {
      head = r.sha; saved = r.content; draft = clone(saved);
      show('app'); render();
    });
  }
  $('#login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = this.querySelector('[type=submit]');
    token = $('#token').value.trim();
    btn.disabled = true; btn.textContent = 'Connecting…';
    // storing an unused blob is the only way to confirm the key may write; it changes nothing on the site
    addBlob('key check', 'utf-8').then(start).then(function () {
      try { ($('#remember').checked ? localStorage : sessionStorage).setItem(KEY, token); } catch (x) {}
      $('#token').value = '';
    }).catch(function (x) { token = ''; loginError(x.message); })
      .then(function () { btn.disabled = false; btn.textContent = 'Connect'; });
  });
  $('#signout').addEventListener('click', function () {
    if (dirty() && !confirm('You have changes that are not published. Sign out and lose them?')) return;
    forget(); draft = saved = null; files = {}; note = ''; bar(); loginError('');
  });

  // ---------- drawing ----------
  function photoUrl(p, big) {
    if (!p) return '../img/logo.jpg';
    if (files[p]) return files[p].url;
    if (p.indexOf('u:') === 0) return 'https://images.unsplash.com/photo-' + p.slice(2) + (big ? '?w=1600' : '?w=170&h=170&fit=crop&crop=entropy') + '&auto=format&q=75';
    // read from GitHub so a photo shows here even before the site has rebuilt
    if (p.indexOf('img/uploads/') === 0) return 'https://raw.githubusercontent.com/' + OWNER + '/' + REPO + '/' + head + '/' + p;
    return '../' + p;
  }
  function el(tag, props, kids) {
    var n = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) { n[k] = props[k]; });
    (kids || []).forEach(function (k) { if (k) n.append(k); });
    return n;
  }
  function act(text, label, fn, danger) {
    var b = el('button', { type: 'button', className: 'link' + (danger ? ' link--danger' : ''), textContent: text, onclick: fn });
    b.setAttribute('aria-label', text + ': ' + label);
    return b;
  }
  function dirty() { return !!draft && (!same(draft.photos, saved.photos) || !same(draft.offers, saved.offers)); }
  function countChanges() {
    var n = 0, ids = Object.keys(Object.assign({}, saved.photos, draft.photos));
    ids.forEach(function (id) { if (saved.photos[id] !== draft.photos[id]) n++; });
    var before = {}, after = {};
    saved.offers.forEach(function (o) { before[o.id] = o; });
    draft.offers.forEach(function (o) { after[o.id] = o; if (!same(o, before[o.id])) n++; });
    saved.offers.forEach(function (o) { if (!after[o.id]) n++; });
    return n || 1; // only the order changed
  }
  function bar() {
    var d = dirty();
    $('#bar').hidden = !d && !note;
    $('#discard').hidden = $('#publish').hidden = !d;
    $('#discard').disabled = $('#publish').disabled = busy;
    var n = d ? countChanges() : 0;
    $('#status').textContent = note || (n + (n === 1 ? ' change' : ' changes') + ' not published yet');
  }
  function changed() { note = ''; render(); }

  function renderDishes() {
    var term = $('#find').value.trim().toLowerCase(), any = false;
    $('#dishes').replaceChildren.apply($('#dishes'), MENU.map(function (c) {
      var lines = c.items.filter(function (d) { return !term || (d.en + ' ' + d.ar).toLowerCase().indexOf(term) > -1; }).map(function (d) {
        var own = draft.photos[d.id], now = own || stock[d.id];
        return el('div', { className: 'line' }, [
          el('img', { src: photoUrl(now), alt: '', loading: 'lazy' }),
          el('div', {}, [
            el('b', { textContent: d.en }),
            own !== saved.photos[d.id] ? el('span', { className: 'state', textContent: 'Not published yet' }) : null,
            el('div', { className: 'line__acts' }, [
              act('Change photo', d.en, function () { pick(1, function (p) { draft.photos[d.id] = p; changed(); }); }),
              act('Adjust', d.en, function () { crop(photoUrl(now, true), 1, function (p) { draft.photos[d.id] = p; changed(); }); }),
              own ? act('Use original', d.en, function () { delete draft.photos[d.id]; changed(); }) : null
            ])
          ])
        ]);
      });
      if (!lines.length) return '';
      any = true;
      return el('section', {}, [el('h2', { textContent: c.en })].concat(lines));
    }));
    $('#none').hidden = any;
  }
  function renderOffers() {
    var before = {};
    saved.offers.forEach(function (o) { before[o.id] = o; });
    var list = draft.offers.map(function (o, i) {
      var move = function (by) { return function () { draft.offers.splice(i + by, 0, draft.offers.splice(i, 1)[0]); changed(); }; };
      var up = act('Move up', o.title, move(-1)), down = act('Move down', o.title, move(1));
      up.disabled = i === 0; down.disabled = i === draft.offers.length - 1;
      return el('div', { className: 'line' + (o.img ? '' : ' line--text') }, [
        o.img ? el('img', { src: photoUrl(o.img), alt: '' }) : null,
        el('div', {}, [
          el('b', { textContent: o.title }),
          el('p', { textContent: (o.price ? (o.from ? 'from ' : '') + o.price + ' EGP' : 'No price') + (o.desc ? ' · ' + o.desc : '') }),
          o.visible === false ? el('span', { className: 'state state--off', textContent: 'Hidden' }) : null,
          !same(o, before[o.id]) ? el('span', { className: 'state', textContent: 'Not published yet' }) : null,
          el('div', { className: 'line__acts' }, [
            act('Edit', o.title, function () { editOffer(o); }), up, down,
            act('Delete', o.title, function () {
              if (!confirm('Delete “' + o.title + '”?')) return;
              draft.offers = draft.offers.filter(function (x) { return x.id !== o.id; });
              changed();
            }, true)
          ])
        ])
      ]);
    });
    if (!list.length) list = [el('p', { textContent: 'No offers. The offers section is hidden on the website until you add one.' })];
    $('#offer-list').replaceChildren.apply($('#offer-list'), list);
  }
  function render() { renderDishes(); renderOffers(); bar(); }

  $('#find').addEventListener('input', renderDishes);
  ['photos', 'offers'].forEach(function (name) {
    $('#tab-' + name).addEventListener('click', function () {
      ['photos', 'offers'].forEach(function (x) {
        $('#' + x).hidden = x !== name;
        $('#tab-' + x).setAttribute('aria-selected', String(x === name));
      });
    });
  });
  document.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { b.closest('dialog').close(); }); });

  // ---------- offer form ----------
  var form = $('#offer-form'), editing = null, offerImg = '';
  function offerPhoto(p) {
    offerImg = p;
    $('#offer-photo').hidden = $('#offer-nophoto').hidden = !p;
    if (p) $('#offer-photo').src = photoUrl(p);
    $('#offer-pick').textContent = p ? 'Change photo' : 'Add photo';
  }
  function editOffer(o) {
    editing = o;
    $('#offer-heading').textContent = o ? 'Edit offer' : 'New offer';
    o = o || { visible: true };
    ['title', 'title_ar', 'desc', 'desc_ar', 'price', 'was', 'label', 'label_ar'].forEach(function (k) { form.elements[k].value = o[k] || ''; });
    form.elements.from.checked = !!o.from;
    form.elements.highlight.checked = !!o.highlight;
    form.elements.visible.checked = o.visible !== false;
    offerPhoto(o.img || '');
    $('#offer-dialog').showModal();
  }
  $('#add-offer').addEventListener('click', function () { editOffer(null); });
  $('#offer-pick').addEventListener('click', function () { pick(16 / 9, offerPhoto); });
  $('#offer-nophoto').addEventListener('click', function () { offerPhoto(''); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements, title = f.title.value.trim();
    if (!title) { f.title.value = ''; f.title.reportValidity(); return; }
    var o = {
      id: editing ? editing.id : 'offer-' + Date.now().toString(36),
      title: title, label: f.label.value.trim(), desc: f.desc.value.trim(),
      title_ar: f.title_ar.value.trim(), label_ar: f.label_ar.value.trim(), desc_ar: f.desc_ar.value.trim(),
      price: Number(f.price.value) || 0, was: Number(f.was.value) || 0, from: f.from.checked, highlight: f.highlight.checked, visible: f.visible.checked, img: offerImg
    };
    // the Arabic version of the picture belongs to the old photo, so a new photo replaces both
    if (editing && editing.img_ar && editing.img === offerImg) o.img_ar = editing.img_ar;
    if (editing) draft.offers = draft.offers.map(function (x) { return x.id === o.id ? o : x; });
    else draft.offers.unshift(o);
    $('#offer-dialog').close();
    changed();
  });

  // ---------- photo picking and cropping ----------
  var cv = $('#crop'), cx = cv.getContext('2d'), view = null;
  function pick(ratio, done) {
    var input = $('#file');
    input.value = '';
    input.onchange = function () {
      if (!input.files[0]) return;
      var url = URL.createObjectURL(input.files[0]);
      crop(url, ratio, done, function () { URL.revokeObjectURL(url); });
    };
    input.click();
  }
  function crop(url, ratio, done, cleanup) {
    var img = new Image();
    if (/^https:/.test(url)) img.crossOrigin = 'anonymous';
    img.onload = function () {
      if (cleanup) cleanup();
      // work on a copy no larger than needed; this also applies the phone's rotation and drops location data
      var k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
      var c = el('canvas', { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      cv.width = 1200; cv.height = Math.round(1200 / ratio);
      view = { src: c, x: 0, y: 0, zoom: 1, done: done };
      $('#zoom').value = 1;
      draw();
      $('#crop-dialog').showModal();
    };
    img.onerror = function () {
      if (cleanup) cleanup();
      alert('This photo could not be opened. Try a JPG or PNG.');
    };
    img.src = url;
  }
  function draw() {
    var s = view.src, k = Math.max(cv.width / s.width, cv.height / s.height) * view.zoom;
    var w = s.width * k, h = s.height * k, mx = (w - cv.width) / 2, my = (h - cv.height) / 2;
    view.x = Math.max(-mx, Math.min(mx, view.x));
    view.y = Math.max(-my, Math.min(my, view.y));
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(s, (cv.width - w) / 2 + view.x, (cv.height - h) / 2 + view.y, w, h);
  }
  function setZoom(z) {
    z = Math.max(1, Math.min(4, z));
    view.x *= z / view.zoom; view.y *= z / view.zoom; view.zoom = z;
    $('#zoom').value = z; draw();
  }
  $('#zoom').addEventListener('input', function () { setZoom(Number(this.value)); });
  $('#rotate').addEventListener('click', function () {
    var s = view.src, c = el('canvas', { width: s.height, height: s.width }), g = c.getContext('2d');
    g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(s, 0, 0);
    view.src = c; view.x = view.y = 0; draw();
  });
  var fingers = {};
  function spread() { var p = Object.values(fingers); return p.length === 2 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0; }
  cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); fingers[e.pointerId] = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointermove', function (e) {
    var f = fingers[e.pointerId]; if (!f) return;
    var was = spread(), k = cv.width / cv.clientWidth, dx = e.clientX - f.x, dy = e.clientY - f.y;
    f.x = e.clientX; f.y = e.clientY;
    if (was) setZoom(view.zoom * spread() / was);
    else { view.x += dx * k; view.y += dy * k; draw(); }
  });
  ['pointerup', 'pointercancel'].forEach(function (t) { cv.addEventListener(t, function (e) { delete fingers[e.pointerId]; }); });
  cv.addEventListener('keydown', function (e) {
    var d = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, -30], ArrowDown: [0, 30] }[e.key];
    if (d) { e.preventDefault(); view.x += d[0]; view.y += d[1]; draw(); }
  });
  function toJpeg(c, q) { return new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', q); }); }
  $('#crop-ok').addEventListener('click', function () {
    var btn = this, done = view.done;
    var s = el('canvas', { width: 400, height: Math.round(400 * cv.height / cv.width) }), g = s.getContext('2d');
    g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, s.width, s.height);
    btn.disabled = true;
    Promise.all([toJpeg(cv, .82), toJpeg(s, .8)]).then(function (b) {
      var path = 'img/uploads/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '.jpg';
      files[path] = { full: b[0], small: b[1], url: URL.createObjectURL(b[0]) };
      $('#crop-dialog').close();
      done(path);
    }).then(function () { btn.disabled = false; });
  });

  // ---------- publish ----------
  function uploadsIn(c) {
    return Object.keys(c.photos).map(function (k) { return c.photos[k]; })
      .concat(c.offers.map(function (o) { return o.img; }), c.offers.map(function (o) { return o.img_ar; }))
      .filter(function (p) { return p && p.indexOf('img/uploads/') === 0; });
  }
  var small = function (p) { return p.replace(/\.jpg$/, '-s.jpg'); };

  function publish() {
    if (busy) return;
    busy = true; note = 'Publishing…'; bar();
    document.body.inert = true;
    var remote, next;
    readRemote().then(function (r) {
      remote = r;
      // keep edits made meanwhile on another device: only apply what was changed here
      next = clone(r.content);
      Object.keys(Object.assign({}, saved.photos, draft.photos)).forEach(function (id) {
        if (saved.photos[id] === draft.photos[id]) return;
        if (draft.photos[id]) next.photos[id] = draft.photos[id]; else delete next.photos[id];
      });
      if (!same(saved.offers, draft.offers)) {
        if (!same(r.content.offers, saved.offers) && !confirm('The offers were also changed on another device. Replace them with yours?')) {
          throw new Error('Not published. Reload the page to see the other changes.');
        }
        next.offers = clone(draft.offers);
      }
      next.updated = new Date().toISOString();
      return api('/git/commits/' + r.sha);
    }).then(function (commit) {
      var now = uploadsIn(next), tree = [], jobs = [];
      var add = function (path, sha) { tree.push({ path: path, mode: '100644', type: 'blob', sha: sha }); };
      now.forEach(function (p) {
        if (!files[p]) return;
        [[p, files[p].full], [small(p), files[p].small]].forEach(function (f) {
          jobs.push(toBase64(f[1]).then(function (b) { return addBlob(b, 'base64'); }).then(function (sha) { add(f[0], sha); }));
        });
      });
      jobs.push(addBlob(JSON.stringify(next, null, 2) + '\n', 'utf-8').then(function (sha) { add('content.json', sha); }));
      // remove uploaded photos nothing uses any more
      uploadsIn(remote.content).forEach(function (p) { if (now.indexOf(p) < 0) { add(p, null); add(small(p), null); } });
      return Promise.all(jobs).then(function () {
        return api('/git/trees', { method: 'POST', body: { base_tree: commit.tree.sha, tree: tree } });
      });
    }).then(function (t) {
      return api('/git/commits', { method: 'POST', body: { message: 'Update photos and offers from the admin page', tree: t.sha, parents: [remote.sha] } });
    }).then(function (c) {
      return api('/git/refs/heads/' + BRANCH, { method: 'PATCH', body: { sha: c.sha, force: false } }).then(function () { return c.sha; });
    }).then(function (sha) {
      head = sha; saved = next; draft = clone(next);
      note = 'Saved. The website updates in about a minute…';
      waitUntilLive(next.updated, 0);
    }).catch(function (e) {
      if (e.status === 409 || e.status === 422) e = new Error('The website was changed at the same moment. Press Publish again.');
      note = '';
      alert(e.message + '\n\nYour changes are still here.');
    }).then(function () { busy = false; document.body.inert = false; render(); });
  }
  function waitUntilLive(stamp, tries) {
    if (!saved || saved.updated !== stamp) return;
    fetch('../content.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (c) { return c.updated >= stamp; }, function () { return false; }).then(function (live) {
      if (!saved || saved.updated !== stamp) return;
      if (live || tries > 40) {
        if (!note) return; // the user has moved on to new edits
        note = live ? 'Your changes are live on the website.' : 'Saved, but the website is taking longer than usual to update. Check it again in a few minutes.';
        bar();
      } else setTimeout(waitUntilLive, 8000, stamp, tries + 1);
    });
  }
  $('#publish').addEventListener('click', publish);
  $('#discard').addEventListener('click', function () {
    if (!confirm('Discard all changes that are not published?')) return;
    draft = clone(saved); files = {}; changed();
  });
  window.addEventListener('beforeunload', function (e) { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });

  // ---------- go ----------
  try { token = localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || ''; } catch (e) {}
  if (token) start().catch(function (e) { if (e.status === 401) forget(); loginError(e.message); });
  else show('login');
})();
