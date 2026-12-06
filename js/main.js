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
      // Wechsel von einer offenen Dienstleistung zur anderen: Inhalt direkt tauschen, ohne erst zu- und wieder aufzuklappen
      var wechsel = !war && Array.prototype.some.call(eintraege, function (x) { return x.classList.contains('offen'); });
      var liste = e.parentNode;
      if (wechsel) {
        var alt = Array.prototype.filter.call(eintraege, function (x) { return x.classList.contains('offen'); })[0];
        liste.classList.add('wechsel'); alt.classList.add('geht');
        window.setTimeout(function () { liste.classList.remove('wechsel'); alt.classList.remove('geht'); }, 340);
      }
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
  var fig = document.querySelector('.druck-anim');
  var buehne = fig;
  if (!fig || !buehne || !window.matchMedia || !document.documentElement.classList.contains('js')) { return; }
  if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) { return; }
  var GESAMT = 30 * 500 + 350 + 800; // ms
  var rahmen = false;
  function setze() {
    rahmen = false;
    var r = buehne.getBoundingClientRect();
    var vh = window.innerHeight;
    var von = vh * 0.85, bis = vh * 0.2;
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

/* Deutschlandkarte: Lupe über Walheim; beim Zeigen schrumpft die Karte und die Lupe fährt nach links aus */
(function () {
  var f = document.querySelector('.karte-de'), ic = f && f.querySelector('.lk');
  if (!ic) return;
  ic.addEventListener('mouseenter', function () { f.classList.add('offen'); });
  f.addEventListener('mouseleave', function () { f.classList.remove('offen'); });
  ic.addEventListener('click', function () { f.classList.toggle('offen'); });
  ic.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f.classList.toggle('offen'); } });
  f.addEventListener('click', function (e) { if (!ic.contains(e.target) && !e.target.closest('.lz')) f.classList.remove('offen'); });
})();
