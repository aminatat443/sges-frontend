(function () {
  'use strict';

  const config = window.SGES_CONFIG || {};
  const portalUrl = String(window.SGES_PATIENT_PORTAL_URL || config.PATIENT_PORTAL_URL || '').replace(/\/+$/, '');
  const error = document.getElementById('portal-error');

  if (!portalUrl) {
    if (error) error.hidden = false;
    return;
  }

  let destination;
  try {
    destination = new URL(portalUrl + '/');
  } catch {
    if (error) error.hidden = false;
    return;
  }
  if (!['http:', 'https:'].includes(destination.protocol)) {
    if (error) error.hidden = false;
    return;
  }
  destination.search = '';
  destination.searchParams.set('portal', '1');

  const requestedAuth = new URLSearchParams(window.location.search).get('auth');
  if (requestedAuth === 'echec' || requestedAuth === 'inscription') {
    destination.searchParams.set('auth', requestedAuth);
  } else if (window.location.hash === '#connexion' || requestedAuth === 'connexion') {
    destination.searchParams.set('auth', 'connexion');
  }

  window.location.replace(destination.toString());
})();
