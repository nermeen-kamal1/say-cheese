// Say Cheese — Arabic / English switch.
// Pages are written in English; the Arabic text sits next to it in data-ar (or data-ar-<attribute>).
(function () {
  var KEY = 'say-cheese-lang', saved = null, root = document.documentElement;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  // first visit: follow the phone's language
  var ar = saved ? saved === 'ar' : /^ar/i.test(navigator.language || '');
  window.SC_AR = ar;
  window.SC_T = function (en, arabic) { return ar ? arabic || en : en || arabic; };
  if (ar) { root.lang = 'ar'; root.dir = 'rtl'; root.style.visibility = 'hidden'; }
  document.addEventListener('DOMContentLoaded', function () {
    if (ar) {
      document.querySelectorAll('[data-ar]').forEach(function (n) { n.innerHTML = n.dataset.ar; });
      ['aria-label', 'placeholder', 'alt', 'title'].forEach(function (a) {
        document.querySelectorAll('[data-ar-' + a + ']').forEach(function (n) { n.setAttribute(a, n.getAttribute('data-ar-' + a)); });
      });
      root.style.visibility = '';
    }
    var b = document.getElementById('lang');
    b.lang = ar ? 'en' : 'ar';
    b.addEventListener('click', function () {
      try { localStorage.setItem(KEY, ar ? 'en' : 'ar'); } catch (e) {}
      location.reload();
    });
  });
})();
