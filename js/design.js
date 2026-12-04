// Hell/Dunkel: Standard dunkel, die Wahl wird im Browser gemerkt (nur diese Einstellung, keine Daten an Dritte)
(function () {
  var wurzel = document.documentElement, wahl = 'dunkel';
  try { if (localStorage.getItem('design') === 'hell') { wahl = 'hell'; } } catch (e) {}
  wurzel.setAttribute('data-theme', wahl);
  document.addEventListener('DOMContentLoaded', function () {
    var kopf = document.querySelector('.kopf .huelle');
    if (!kopf) { return; }
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'design-knopf';
    function zeige() {
      var dunkel = wurzel.getAttribute('data-theme') === 'dunkel';
      b.textContent = dunkel ? '\u2600' : '\u263E';
      var t = dunkel ? 'Helles Design einschalten' : 'Dunkles Design einschalten';
      b.setAttribute('aria-label', t); b.title = t;
    }
    b.addEventListener('click', function () {
      var neu = wurzel.getAttribute('data-theme') === 'dunkel' ? 'hell' : 'dunkel';
      wurzel.setAttribute('data-theme', neu);
      try { localStorage.setItem('design', neu); } catch (e) {}
      zeige();
    });
    zeige(); kopf.appendChild(b);
  });
})();
