(function () {
  'use strict';

  const config = window.SGES_CONFIG || {};
  const baseUrl = String(config.API_URL || '').replace(/\/+$/, '');
  const csrfStorageKey = 'sges_csrf_token';
  const requestTimeoutMs = 15000;

  async function fetchWithTimeout(url, options) {
    const controller = new AbortController();
    const timeout = window.setTimeout(function () {
      controller.abort();
    }, requestTimeoutMs);

    try {
      return await fetch(url, Object.assign({}, options, { signal: controller.signal }));
    } finally {
      window.clearTimeout(timeout);
    }
  }

  function networkError(error, fallbackMessage) {
    if (error && error.name === 'AbortError') {
      return new Error('La requête API a dépassé le délai autorisé. Le backend est peut-être indisponible.');
    }
    return new Error(fallbackMessage);
  }

  function saveCsrfToken(payload) {
    const token = payload && payload.data && payload.data.csrf_token;
    if (typeof token === 'string' && token !== '') {
      sessionStorage.setItem(csrfStorageKey, token);
    }
  }

  async function request(path, options) {
    if (!baseUrl) {
      throw new Error('L’URL de l’API SGES n’est pas configurée. Vérifiez SGES_API_URL dans le build Netlify.');
    }

    const settings = Object.assign({
      credentials: 'include',
      headers: { 'Accept': 'application/json' }
    }, options || {});
    settings.headers = settings.headers || {};

    if (settings.body && !(settings.body instanceof FormData)) {
      settings.headers['Content-Type'] = 'application/json';
    }

    const csrfToken = sessionStorage.getItem(csrfStorageKey);
    if (csrfToken) {
      settings.headers['X-CSRF-Token'] = csrfToken;
    }

    let response;
    try {
      response = await fetchWithTimeout(baseUrl + path, settings);
    } catch (error) {
      throw networkError(error, 'Impossible de joindre l’API SGES. Vérifiez la disponibilité du backend et sa configuration CORS.');
    }

    let payload = {};
    try {
      payload = await response.json();
    } catch (error) {
      const invalidResponse = new Error('L’API SGES a renvoyé une réponse non JSON (HTTP ' + response.status + ').');
      invalidResponse.status = response.status;
      throw invalidResponse;
    }

    if ((path === '/api/v1/auth/login' || path === '/api/v1/auth/csrf') && response.ok) {
      saveCsrfToken(payload);
    }

    if (response.status === 401 && path !== '/api/v1/auth/login') {
      let refreshResponse;
      try {
        refreshResponse = await fetchWithTimeout(baseUrl + '/api/v1/auth/refresh', {
          method: 'POST',
          credentials: 'include',
          headers: Object.assign({ 'Accept': 'application/json' }, csrfToken ? { 'X-CSRF-Token': csrfToken } : {})
        });
      } catch (error) {
        throw networkError(error, 'Impossible de renouveler la session SGES.');
      }

      if (refreshResponse.ok) {
        let refreshPayload;
        try {
          refreshPayload = await refreshResponse.json();
        } catch (error) {
          throw new Error('Le serveur a renvoye une reponse invalide.');
        }
        saveCsrfToken(refreshPayload);
        const renewedCsrfToken = sessionStorage.getItem(csrfStorageKey);
        if (renewedCsrfToken) {
          settings.headers['X-CSRF-Token'] = renewedCsrfToken;
        }

        try {
          response = await fetchWithTimeout(baseUrl + path, settings);
        } catch (error) {
          throw networkError(error, 'Impossible de joindre le serveur SGES.');
        }
        try {
          payload = await response.json();
        } catch (error) {
          throw new Error('Le serveur a renvoye une reponse invalide.');
        }
      }
    }

    if (response.status === 401) {
      window.dispatchEvent(new CustomEvent('sges:unauthorized'));
    }

    if (!response.ok) {
      const error = new Error(payload.message || 'Une erreur est survenue.');
      error.status = response.status;
      error.errors = payload.errors || {};
      throw error;
    }

    return payload;
  }

  window.SgesApi = {
    get: function (path) {
      return request(path, { method: 'GET' });
    },
    post: function (path, body) {
      return request(path, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body) });
    },
    put: function (path, body) {
      return request(path, { method: 'PUT', body: JSON.stringify(body) });
    },
    patch: function (path, body) {
      return request(path, { method: 'PATCH', body: JSON.stringify(body) });
    },
    delete: function (path) {
      return request(path, { method: 'DELETE' });
    }
  };
})();
