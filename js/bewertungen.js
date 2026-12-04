// Google-Bewertungen (Featurable) werden erst nach Klick geladen, damit vorher keine Daten an Dritte gehen.
(function () {
  var knopf = document.getElementById('bewertungen-laden');
  var box = document.getElementById('bewertungen-box');
  if (!knopf || !box) { return; }
  function laden() {
    if (document.getElementById('featurable-04f1065d-1ec9-4417-9d6d-398b9bbcbce0')) { return; }
    box.textContent = '';
    var widget = document.createElement('div');
    widget.id = 'featurable-04f1065d-1ec9-4417-9d6d-398b9bbcbce0';
    widget.setAttribute('data-featurable-async', '');
    box.appendChild(widget);
    box.classList.add('geladen');
    var s = document.createElement('script');
    s.src = 'https://featurable.com/assets/bundle.js';
    s.charset = 'UTF-8';
    s.async = true;
    s.onerror = function () {
      box.classList.remove('geladen');
      box.textContent = 'Die Bewertungen konnten nicht geladen werden. Sie finden sie in unserem Google-Profil.';
    };
    document.body.appendChild(s);
  }
  knopf.addEventListener('click', laden);
  if (window.einwilligung && window.einwilligung().extern) { laden(); }
  document.addEventListener('einwilligung-geaendert', function (e) { if (e.detail && e.detail.extern) { laden(); } });
})();
