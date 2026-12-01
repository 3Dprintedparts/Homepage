// Google Maps wird erst nach Klick oder nach Erlaubnis „Externe Inhalte“ geladen.
(function () {
  var box = document.getElementById('karte-box');
  var knopf = document.getElementById('karte-laden');
  if (!box || !knopf) { return; }
  function laden() {
    if (box.querySelector('iframe')) { return; }
    box.textContent = '';
    var f = document.createElement('iframe');
    f.src = 'https://www.google.com/maps?q=' + encodeURIComponent('Bergstraße 5, 74399 Walheim') + '&hl=de&z=15&output=embed';
    f.title = 'Karte: 3Dprintedparts, Bergstraße 5, 74399 Walheim';
    f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
    f.setAttribute('allowfullscreen', '');
    box.appendChild(f);
  }
  knopf.addEventListener('click', laden);
  document.addEventListener('einwilligung-geaendert', function (e) { if (e.detail && e.detail.extern) { laden(); } });
})();
