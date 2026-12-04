(function () {
  var karten = [].slice.call(document.querySelectorAll('.fl-karte'));
  if (!karten.length || !window.HTMLDialogElement) return;
  var dlg = document.createElement('dialog');
  dlg.className = 'fl-box';
  dlg.setAttribute('aria-label', 'Großansicht Oberfläche');
  dlg.innerHTML =
    '<div class="fl-buehne"><img alt="">' +
    '<button type="button" class="fl-zu" aria-label="Schließen">&times;</button>' +
    '<button type="button" class="fl-zur" aria-label="Vorheriges Bild">&#8249;</button>' +
    '<button type="button" class="fl-vor" aria-label="Nächstes Bild">&#8250;</button></div>' +
    '<div class="fl-unter"><h3></h3><p></p><div class="fl-chips"></div></div>';
  document.body.appendChild(dlg);
  var img = dlg.querySelector('img'), h3 = dlg.querySelector('h3'), pp = dlg.querySelector('p');
  var chips = dlg.querySelector('.fl-chips'), zur = dlg.querySelector('.fl-zur'), vor = dlg.querySelector('.fl-vor');
  var aktiv = null, nr = 0, letzter = null;

  function text(k) {
    var t = k.querySelector('.fl-text'), b = t && t.querySelector('b');
    return t ? t.textContent.slice(b ? b.textContent.length : 0).trim() : '';
  }
  function bild(n) {
    var ids = aktiv.getAttribute('data-gross').split('|');
    var namen = aktiv.getAttribute('data-namen').split('|');
    nr = (n + ids.length) % ids.length;
    var klein = aktiv.querySelectorAll('img')[nr];
    img.src = '../img/oberflaeche-' + ids[nr] + '-gross.jpg';
    img.alt = klein ? klein.alt : '';
    h3.textContent = aktiv.querySelector('.fl-name').textContent;
    pp.textContent = text(aktiv);
    [].forEach.call(chips.children, function (b, i) { b.setAttribute('aria-pressed', i === nr ? 'true' : 'false'); });
  }
  function oeffne(k) {
    aktiv = k; letzter = k;
    var ids = k.getAttribute('data-gross').split('|');
    var namen = k.getAttribute('data-namen').split('|');
    chips.innerHTML = '';
    if (ids.length > 1) {
      namen.forEach(function (n, i) {
        var b = document.createElement('button');
        b.type = 'button'; b.textContent = n;
        b.addEventListener('click', function () { bild(i); });
        chips.appendChild(b);
      });
    }
    zur.hidden = vor.hidden = ids.length < 2;
    bild(0);
    dlg.showModal();
  }
  karten.forEach(function (k) {
    k.addEventListener('click', function () { oeffne(k); });
    k.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); oeffne(k); }
    });
  });
  dlg.querySelector('.fl-zu').addEventListener('click', function () { dlg.close(); });
  zur.addEventListener('click', function () { bild(nr - 1); });
  vor.addEventListener('click', function () { bild(nr + 1); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', function (e) {
    if (zur.hidden) return;
    if (e.key === 'ArrowLeft') bild(nr - 1);
    if (e.key === 'ArrowRight') bild(nr + 1);
  });
  dlg.addEventListener('close', function () { if (letzter) letzter.focus(); });
})();
