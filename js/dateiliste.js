// Dateiauswahl mit Liste: jede weitere Auswahl wird angehängt, einzelne Dateien lassen sich entfernen.
(function () {
  var MAX = 5, JE = 10 * 1024 * 1024, GESAMT = 24 * 1024 * 1024;
  function groesse(n) { return n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function key(f) { return f.name + '|' + f.size + '|' + f.lastModified; }
  Array.prototype.forEach.call(document.querySelectorAll('input[type=file][multiple]'), function (eingabe) {
    if (typeof DataTransfer === 'undefined') { return; }
    var liste = [];
    var ul = document.createElement('ul'); ul.className = 'datei-auswahl'; ul.setAttribute('aria-live', 'polite');
    var meldung = document.createElement('p'); meldung.className = 'klein-text datei-meldung'; meldung.hidden = true;
    eingabe.insertAdjacentElement('afterend', ul); ul.insertAdjacentElement('afterend', meldung);

    function uebernehmen() {
      var dt = new DataTransfer();
      liste.forEach(function (f) { dt.items.add(f); });
      eingabe.files = dt.files;
    }
    function zeichnen() {
      ul.textContent = '';
      var summe = 0, zuGross = false;
      liste.forEach(function (f, i) {
        summe += f.size;
        var li = document.createElement('li');
        var name = document.createElement('span'); name.className = 'd-name'; name.textContent = f.name;
        var gr = document.createElement('span'); gr.className = 'd-gr'; gr.textContent = groesse(f.size);
        if (f.size > JE) { gr.classList.add('zu-gross'); zuGross = true; }
        var weg = document.createElement('button'); weg.type = 'button'; weg.className = 'd-weg'; weg.textContent = '×';
        weg.setAttribute('aria-label', f.name + ' entfernen');
        weg.addEventListener('click', function () { liste.splice(i, 1); uebernehmen(); zeichnen(); });
        li.appendChild(name); li.appendChild(gr); li.appendChild(weg); ul.appendChild(li);
      });
      var text = '';
      if (zuGross) { text = 'Eine Datei ist größer als 10 MB und kann nicht gesendet werden.'; }
      else if (summe > GESAMT) { text = 'Zusammen mehr als 24 MB – bitte einzelne Dateien entfernen.'; }
      meldung.textContent = text; meldung.hidden = !text;
    }
    eingabe.addEventListener('change', function () {
      var neu = Array.prototype.slice.call(eingabe.files);
      var vorhanden = {}; liste.forEach(function (f) { vorhanden[key(f)] = true; });
      var voll = false;
      neu.forEach(function (f) {
        if (vorhanden[key(f)]) { return; }
        if (liste.length >= MAX) { voll = true; return; }
        liste.push(f); vorhanden[key(f)] = true;
      });
      uebernehmen(); zeichnen();
      if (voll) { meldung.textContent = 'Es sind höchstens ' + MAX + ' Dateien möglich.'; meldung.hidden = false; }
    });
    if (eingabe.form) { eingabe.form.addEventListener('reset', function () { liste = []; window.setTimeout(zeichnen, 0); }); }
  });
})();
