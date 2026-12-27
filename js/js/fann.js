/*
 * Module demo CHU Novacare - comportements front (PWA + verrouillage lecture seule).
 * Autonome et additif : n'altere PAS l'identite visuelle ni le comportement existant de SGES.
 * A inclure sur les pages de la demo : <script src="assets/js/fann.js" defer></script>
 */
(function () {
  'use strict';

  // 1) Enregistrement du Service Worker (PWA hors-ligne + 503 si SENUM SA coupe).
  if ('serviceWorker' in navigator) {
    var scriptUrl = document.currentScript ? document.currentScript.src : window.location.href;
    var workerUrl = new URL('../../../sw.js', scriptUrl);
    var scopeUrl = new URL('../../../', scriptUrl);
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(workerUrl.href, { scope: scopeUrl.pathname }).catch(function () {
        /* Enregistrement PWA facultatif : on ignore silencieusement en cas d'echec. */
      });
    });
  }

  // 2) Verrouillage en lecture seule des donnees OFFICIELLES venues de l'Etat (DPU national).
  //    Tout conteneur portant [data-sges-officiel] voit ses champs desactives + un cadenas 🔒.
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-sges-officiel]').forEach(function (bloc) {
      bloc.classList.add('sges-officiel-verrouille');
      bloc.querySelectorAll('input, select, textarea, button').forEach(function (champ) {
        champ.setAttribute('readonly', 'readonly');
        champ.setAttribute('disabled', 'disabled');
      });
      if (!bloc.querySelector('.sges-officiel-cadenas')) {
        var badge = document.createElement('span');
        badge.className = 'sges-officiel-cadenas';
        badge.textContent = '🔒 Donnee officielle (Etat) - lecture seule';
        bloc.prepend(badge);
      }
    });
  });
})();
