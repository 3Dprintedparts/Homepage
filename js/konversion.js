// Google Ads: meldet eine Anfrage als Conversion, wenn die Danke-Seite nach dem Absenden des Kontaktformulars erscheint.
// Nur mit Marketing-Einwilligung (siehe consent.js). Pro Browsersitzung höchstens einmal.
(function () {
  var LABEL = 'Ln42CJrRwK8cEOb4oeE_';   // Conversion "Kontaktformular" (AW-17115413606)
  var MERKER = 'dpp-konv-kontakt';
  if (/[?&]b=1(&|$)/.test(location.search)) { return; }   // Spam-Falle: nicht zählen
  function melden() {
    try { if (sessionStorage.getItem(MERKER)) { return; } } catch (e) {}
    if (window.dppConversion && window.dppConversion(LABEL)) {
      try { sessionStorage.setItem(MERKER, '1'); } catch (e) {}
    }
  }
  document.addEventListener('dpp-marketing-erlaubt', melden);
  window.addEventListener('load', melden);
})();
