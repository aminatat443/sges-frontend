(function () {
  'use strict';

  const pathSegments = window.location.pathname.split('/').filter(Boolean);
  const frontendIndex = pathSegments.lastIndexOf('frontend');
  const isLocalHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const projectPath = pathSegments.slice(0, frontendIndex);
  const localApiUrl = isLocalHost && frontendIndex !== -1
    ? window.location.origin + (projectPath.length ? '/' + projectPath.join('/') : '') + '/backend/public'
    : '';
  const localPatientPortalUrl = isLocalHost && frontendIndex !== -1
    ? window.location.origin + (projectPath.length ? '/' + projectPath.join('/') : '') + '/frontend'
    : '';

  window.SGES_CONFIG = {
    API_URL: window.SGES_API_URL || localApiUrl,
    PATIENT_PORTAL_URL: window.SGES_PATIENT_PORTAL_URL || localPatientPortalUrl
  };
})();
