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
  art.addEventListener('change', umschalten);
  umschalten();
})();
