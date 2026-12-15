// Kontaktformular: Bei „Kundenbereich: Zugang anfragen“ entfallen Material, Farbe und Dateien.
// Außerdem füllt der Link aus dem Kundenbereich (?thema=zugang) Thema und Nachricht vor.
(function () {
  var art = document.getElementById('f-art');
  var text = document.getElementById('f-text');
  if (!art) { return; }
  var ZUGANG = 'Kundenbereich: Zugang anfragen';
  var VORLAGE = 'Bitte richten Sie mir einen Zugang zum Kundenbereich ein.\nMeine Kundennummer (falls bekannt): ';
  var teile = document.querySelectorAll('[data-nur-projekt]');
  function umschalten() {
    var zugang = art.value === ZUGANG;
    teile.forEach(function (t) {
      t.hidden = zugang;
      t.querySelectorAll('input, select').forEach(function (f) { f.disabled = zugang; });
    });
    if (zugang && text && !text.value) { text.value = VORLAGE; }
    else if (!zugang && text && text.value === VORLAGE) { text.value = ''; }
  }
  if (/[?&]thema=zugang(&|$)/.test(location.search)) { art.value = ZUGANG; }

  // Entwurf aus dem Schriftzugdesigner (?schriftzug=1&text=...): Thema, Material, Farbe und Nachricht vorbelegen
  (function () {
    if (!/[?&]schriftzug=1(&|$)/.test(location.search)) { return; }
    var q = new URLSearchParams(location.search), g = function (k) { return (q.get(k) || '').slice(0, 80); };
    art.value = '3D-Druck';
    var mat = document.getElementById('f-mat'), farbe = document.getElementById('f-farbe');
    if (mat) { for (var i = 0; i < mat.options.length; i++) { if (mat.options[i].text === g('material')) { mat.selectedIndex = i; } } }
    if (farbe) { farbe.value = g('farbe'); }
    if (text && !text.value) {
      text.value = 'Anfrage aus dem Schriftzugdesigner (freistehende 3D-gedruckte Buchstaben)\n\n' +
        'Text: ' + g('text') + '\nSchrift: ' + g('schrift') + '\nBuchstabenhöhe: ' + g('hoehe') + ' cm\nDicke: ' + g('dicke') + ' mm\n' +
        'Gesamtbreite ca.: ' + g('breite') + ' cm\nMaterial: ' + g('material') + '\nFarbe: ' + g('farbe') + '\nStückzahl: ' + g('menge') + '\n\nWeitere Wünsche: ';
    }
  })();
  art.addEventListener('change', umschalten);
  umschalten();
})();
