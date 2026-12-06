// Hell/Dunkel: Standard nach Systemeinstellung des Besuchers, die Wahl wird im Browser gemerkt (nur diese Einstellung, keine Daten an Dritte)
(function () {
  var wurzel = document.documentElement, wahl = 'hell', mq = null, gespeichert = '';
  try { mq = window.matchMedia('(prefers-color-scheme: dark)'); if (mq.matches) { wahl = 'dunkel'; } } catch (e) {}
  try { gespeichert = localStorage.getItem('design') || ''; } catch (e) {}
  if (gespeichert === 'hell' || gespeichert === 'dunkel') { wahl = gespeichert; }
  wurzel.setAttribute('data-theme', wahl);
  // ohne eigene Wahl folgt die Seite einer Änderung der Systemeinstellung
  if (mq && !gespeichert && mq.addEventListener) {
    mq.addEventListener('change', function (e) {
      try { if (localStorage.getItem('design')) { return; } } catch (x) {}
      wurzel.setAttribute('data-theme', e.matches ? 'dunkel' : 'hell');
      var k = document.querySelector('.design-knopf'); if (k) { k.dispatchEvent(new Event('stand')); }
    });
  }
  document.addEventListener('DOMContentLoaded', function () {
    // Farbfilter: dunkles Logo im dunklen Design in hellem Ultramarin statt als Negativ
    var f = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    f.setAttribute('width', '0'); f.setAttribute('height', '0'); f.setAttribute('aria-hidden', 'true'); f.style.position = 'absolute';
    f.innerHTML = '<filter id="logo-hell" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 .62  0 0 0 0 .69  0 0 0 0 .96  0 0 0 1 0"/></filter>';
    document.body.appendChild(f);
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
    b.addEventListener('stand', zeige);
    zeige(); kopf.appendChild(b);
  });
})();

// WhatsApp-Knopf (reiner Link, es wird nichts geladen, bevor man ihn anklickt)
(function () {
  if (/^\/(konto|api|konfig)\b/.test(location.pathname)) { return; }
  document.addEventListener('DOMContentLoaded', function () {
    var a = document.createElement('a');
    a.className = 'wa-knopf';
    a.href = 'https://wa.me/4916092280502?text=' + encodeURIComponent('Hallo, ich habe eine Anfrage zu 3D-Druck, Konstruktion oder 3D-Scan.');
    a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.setAttribute('aria-label', 'Per WhatsApp schreiben (öffnet WhatsApp)');
    a.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="currentColor"><path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.9L2 22l5.25-1.38A9.93 9.93 0 1 0 12.04 2Zm0 18.1c-1.5 0-2.97-.4-4.25-1.17l-.3-.18-3.12.82.83-3.04-.2-.31a8.1 8.1 0 1 1 7.04 3.88Zm4.45-6.07c-.24-.12-1.44-.71-1.66-.79-.22-.08-.39-.12-.55.12-.16.24-.63.79-.77.95-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.94-1.2-.72-.64-1.2-1.43-1.34-1.67-.14-.24-.02-.37.1-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.55-1.32-.75-1.8-.2-.47-.4-.41-.55-.42h-.47c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.7 2.6 4.1 3.64.57.25 1.02.4 1.37.5.58.18 1.1.16 1.51.1.46-.07 1.44-.59 1.64-1.16.2-.57.2-1.06.14-1.16-.06-.1-.22-.16-.46-.28Z"/></svg><span>WhatsApp</span>';
    document.body.appendChild(a);
  });
})();
