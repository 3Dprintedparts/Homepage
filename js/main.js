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

// Hero: Das Drucken des Zahnrads läuft mit dem Scrollen (breit: Kopfbereich bleibt stehen, schmal: Druck folgt dem Scrollen; nicht bei reduzierter Bewegung)
(function () {
  var hero = document.querySelector('.hero');
  var svg = hero && hero.querySelector('svg.bauteil');
  if (!svg || !window.matchMedia || !document.documentElement.classList.contains('js')) { return; }
  var mq = window.matchMedia('(min-width: 1000px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)');
  var huelle = hero.querySelector('.huelle');
  var hinweis = document.createElement('p');
  hinweis.className = 'scroll-hinweis';
  hinweis.setAttribute('aria-hidden', 'true');
  hinweis.textContent = 'Scrollen: Bauteil drucken ↓';
  huelle.appendChild(hinweis);
  var GESAMT = 30 * 500 + 350 + 800; // ms: 30 Schichten à 0,5 s plus Start und letzte Schicht
  var ruhig = window.matchMedia('(prefers-reduced-motion: no-preference)');
  var modus = 'aus'; // 'fest' (breit, Kopfbereich bleibt stehen), 'folge' (schmal, Druck folgt dem Scrollen) oder 'aus'
  var rahmen = false;
  function anims() {
    return document.getAnimations().filter(function (a) { return a.effect && a.effect.target && svg.contains(a.effect.target); });
  }
  function anwenden(p) {
    var t = p * GESAMT;
    anims().forEach(function (a) { a.pause(); a.currentTime = t; });
  }
  function setze() {
    rahmen = false;
    if (modus === 'fest') {
      var weg = hero.offsetHeight - huelle.offsetHeight - parseFloat(getComputedStyle(hero).paddingTop);
      var p = weg > 0 ? Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / weg)) : 0;
      anwenden(p);
      hinweis.classList.toggle('weg', p > 0.04);
    } else if (modus === 'folge') {
      // Schmaler Bildschirm: Fortschritt von ganz oben bis die Grafik im oberen Viertel des Bildschirms steht
      var oben = svg.getBoundingClientRect().top + window.pageYOffset;
      var ziel = oben - window.innerHeight * 0.25;
      if (ziel < 40) { anwenden(1); return; }
      anwenden(Math.min(1, Math.max(0, window.pageYOffset / ziel)));
    }
  }
  function anfrage() { if (!rahmen) { rahmen = true; requestAnimationFrame(setze); } }
  function neuerModus() {
    if (!ruhig.matches) { return 'aus'; }
    return mq.matches ? 'fest' : 'folge';
  }
  function pruefen() {
    var neu = neuerModus();
    if (neu === modus) { return; }
    if (modus !== 'aus') {
      window.removeEventListener('scroll', anfrage); window.removeEventListener('resize', anfrage);
      hero.classList.remove('scroll-druck');
    }
    modus = neu;
    if (modus === 'aus') { anims().forEach(function (a) { a.play(); }); return; }
    if (modus === 'fest') { hero.classList.add('scroll-druck'); }
    window.addEventListener('scroll', anfrage, { passive: true });
    window.addEventListener('resize', anfrage);
    anfrage();
  }
  if (mq.addEventListener) { mq.addEventListener('change', pruefen); ruhig.addEventListener('change', pruefen); }
  window.addEventListener('load', anfrage);
  pruefen();
})();
