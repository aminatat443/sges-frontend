(function () {
  'use strict';

  const config = window.SGES_CONFIG || {};
  const baseUrl = String(config.API_URL || '').replace(/\/+$/, '');
  const csrfStorageKey = 'sges_csrf_token';

  function saveCsrfToken(payload) {
    const token = payload && payload.data && payload.data.csrf_token;
    if (typeof token === 'string' && token !== '') {
      sessionStorage.setItem(csrfStorageKey, token);
    }
  }

  async function request(path, options) {
    if (!baseUrl) {
      throw new Error('L’URL de l’API SGES doit être configurée.');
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
      response = await fetch(baseUrl + path, settings);
    } catch (error) {
      throw new Error('Impossible de joindre le serveur SGES.');
    }

    let payload = {};
    try {
      payload = await response.json();
    } catch (error) {
      throw new Error('Le serveur a renvoye une reponse invalide.');
    }

    if ((path === '/api/v1/auth/login' || path === '/api/v1/auth/csrf') && response.ok) {
      saveCsrfToken(payload);
    }

    if (response.status === 401 && path !== '/api/v1/auth/login') {
      let refreshResponse;
      try {
        refreshResponse = await fetch(baseUrl + '/api/v1/auth/refresh', {
          method: 'POST',
          credentials: 'include',
          headers: Object.assign({ 'Accept': 'application/json' }, csrfToken ? { 'X-CSRF-Token': csrfToken } : {})
        });
      } catch (error) {
        throw new Error('Impossible de renouveler la session SGES.');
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
          response = await fetch(baseUrl + path, settings);
        } catch (error) {
          throw new Error('Impossible de joindre le serveur SGES.');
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
