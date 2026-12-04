(function () {
  var k = [].slice.call(document.querySelectorAll('.fl-karte'));
  var hinweis = document.querySelector('.fl-hinweis');
  var schmal = window.matchMedia('(max-width: 520px)');
  function text(c) { var t = c.querySelector('.fl-text'), h = t && t.querySelector('b'); return t ? t.textContent.slice(h ? h.textContent.length : 0) : ''; }
  function zeige(c) {
    var an = c.classList.contains('an');
    k.forEach(function (x) { x.classList.remove('an'); });
    if (!an) c.classList.add('an');
    if (hinweis) hinweis.textContent = (!an && schmal.matches) ? text(c) : '';
  }
  k.forEach(function (c) {
    c.addEventListener('click', function () { zeige(c); });
    c.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zeige(c); }
    });
  });
})();
