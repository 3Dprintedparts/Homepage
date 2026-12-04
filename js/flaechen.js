(function () {
  var w = document.querySelector('.fl-wahl');
  if (!w) return;
  var panels = [].slice.call(w.querySelectorAll('.fl-panel'));
  var tabs = document.createElement('div');
  tabs.className = 'fl-tabs';
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', 'Fläche wählen');
  var btns = panels.map(function (p, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = p.getAttribute('data-name');
    b.setAttribute('aria-controls', p.id);
    b.addEventListener('click', function () { zeige(i); });
    tabs.appendChild(b);
    return b;
  });
  w.insertBefore(tabs, w.firstChild);

  var bild = w.querySelector('.fl-bild.mehrere');
  var figs = bild ? [].slice.call(bild.querySelectorAll('figure')) : [];
  if (bild) {
    bild.classList.add('js-an');
    var chips = document.createElement('div');
    chips.className = 'fl-chips';
    var cb = figs.map(function (f, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = f.querySelector('figcaption').textContent;
      b.addEventListener('click', function () { variante(i); });
      chips.appendChild(b);
      return b;
    });
    bild.parentNode.querySelector('.fl-text').appendChild(chips);
  }
  function variante(n) {
    figs.forEach(function (f, i) { f.hidden = i !== n; });
    cb.forEach(function (b, i) { b.setAttribute('aria-pressed', i === n ? 'true' : 'false'); });
  }
  function zeige(n) {
    panels.forEach(function (p, i) { p.hidden = i !== n; });
    btns.forEach(function (b, i) { b.setAttribute('aria-selected', i === n ? 'true' : 'false'); });
  }
  if (bild) variante(0);
  zeige(0);
})();
