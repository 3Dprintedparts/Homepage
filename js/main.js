// 3Dprintedparts: Menü auf dem Handy und Formular erst nach Klick laden (Datenschutz)
(function () {
  var knopf = document.querySelector('.menue-knopf');
  var nav = document.getElementById('nav');
  if (knopf && nav) {
    knopf.addEventListener('click', function () {
      var offen = nav.classList.toggle('offen');
      knopf.setAttribute('aria-expanded', offen ? 'true' : 'false');
    });
  }
  var t = document.querySelector('input[name=t]');
  if (t) { t.value = Math.floor(Date.now() / 1000); }
  // Leistungen: ein Eintrag offen, passendes Bild auf der Bühne
  var eintraege = document.querySelectorAll('.akkordeon .eintrag');
  var figuren = document.querySelectorAll('.buehne figure');
  eintraege.forEach(function (e) {
    var k = e.querySelector('.kopf-e');
    k.addEventListener('click', function () {
      var war = e.classList.contains('offen');
      eintraege.forEach(function (x) {
        x.classList.remove('offen');
        x.querySelector('.kopf-e').setAttribute('aria-expanded', 'false');
      });
      var zeige = war ? 'logo' : e.getAttribute('data-k');
      if (!war) {
        e.classList.add('offen');
        k.setAttribute('aria-expanded', 'true');
      }
      figuren.forEach(function (f) { f.classList.toggle('aktiv', f.getAttribute('data-k') === zeige); });
    });
  });
})();

// Zahlen-Leiste: beim Sichtbarwerden hochzählen (ohne Bewegung bei reduzierter Animation)
(function () {
  var zahlen = document.querySelectorAll('.zahl[data-ziel]');
  if (!zahlen.length) { return; }
  var fmt = function (n) { return n.toLocaleString('de-DE'); };
  var los = function (el) {
    var ziel = parseInt(el.getAttribute('data-ziel'), 10);
    var plus = el.getAttribute('data-plus') || '';
    var dauer = 1600, start = null;
    var schritt = function (ts) {
      if (start === null) { start = ts; }
      var p = Math.min((ts - start) / dauer, 1);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(ziel * e)) + (p < 1 ? '' : plus);
      if (p < 1) { requestAnimationFrame(schritt); }
    };
    requestAnimationFrame(schritt);
  };
  var reduziert = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduziert || !('IntersectionObserver' in window)) { return; }
  var io = new IntersectionObserver(function (eintraege) {
    eintraege.forEach(function (e) {
      if (e.isIntersecting) { los(e.target); io.unobserve(e.target); }
    });
  }, { threshold: 0.6 });
  zahlen.forEach(function (z) { z.textContent = '0'; io.observe(z); });
})();

// Leistungen-Bühne: Das Drucken des Zahnrads füllt sich mit dem Scrollen (nicht bei reduzierter Bewegung)
(function () {
  var fig = document.querySelector('.buehne figure.logo-figur');
  var buehne = document.querySelector('.buehne');
  if (!fig || !buehne || !window.matchMedia || !document.documentElement.classList.contains('js')) { return; }
  if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) { return; }
  var GESAMT = 30 * 500 + 350 + 800; // ms
  var rahmen = false;
  function setze() {
    rahmen = false;
    var r = buehne.getBoundingClientRect();
    var vh = window.innerHeight;
    var von = vh * 0.9, bis = 120;
    var p = Math.min(1, Math.max(0, (von - r.top) / (von - bis)));
    document.getAnimations().forEach(function (a) {
      if (a.effect && a.effect.target && fig.contains(a.effect.target)) { a.pause(); a.currentTime = p * GESAMT; }
    });
  }
  function anfrage() { if (!rahmen) { rahmen = true; requestAnimationFrame(setze); } }
  window.addEventListener('scroll', anfrage, { passive: true });
  window.addEventListener('resize', anfrage);
  window.addEventListener('load', anfrage);
  new MutationObserver(anfrage).observe(fig, { attributes: true, attributeFilter: ['class'] });
  anfrage();
})();

// Ablauf: Höhe der Liste auf den höchsten aufgeklappten Zustand festlegen, damit nichts springt (bei jeder Breite/Zoomstufe)
(function () {
  var liste = document.querySelector('.schritte');
  if (!liste || !window.matchMedia || !window.matchMedia('(hover: hover)').matches) { return; }
  function messen() {
    liste.style.minHeight = '0px';
    var h0 = liste.offsetHeight, max = 0;
    liste.querySelectorAll('li p').forEach(function (p) { if (p.scrollHeight > max) { max = p.scrollHeight; } });
    liste.style.minHeight = Math.ceil(h0 + max + 4) + 'px';
  }
  messen();
  window.addEventListener('resize', messen);
  window.addEventListener('load', messen);
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(messen); }
})();
