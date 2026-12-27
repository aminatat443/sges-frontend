(function () {
  'use strict';

  const root = document.getElementById('app');
  if (!root) return;

  const pageSize = 25;
  const resources = {
    etablissements: {
      label: 'Etablissements',
      description: 'Etablissements auxquels votre role vous donne acces.',
      columns: [
        ['code_etablissement', 'Code'],
        ['nom', 'Nom'],
        ['region', 'Region'],
        ['commune', 'Commune'],
        ['statut', 'Statut']
      ]
    },
    utilisateurs: {
      label: 'Utilisateurs',
      description: 'Comptes du personnel autorises dans votre perimetre.',
      columns: [
        ['nom_complet', 'Nom'],
        ['email', 'E-mail'],
        ['role_id', 'Role'],
        ['telephone', 'Telephone'],
        ['statut', 'Statut']
      ]
    },
    patients: {
      label: 'Patients',
      description: 'Liste d’identite et de contact; le dossier medical reste protege.',
      columns: [
        ['numero_patient', 'Numero'],
        ['nom_complet', 'Patient'],
        ['date_naissance', 'Date de naissance'],
        ['sexe', 'Sexe'],
        ['telephone', 'Telephone'],
        ['statut', 'Statut']
      ]
    }
  };

  const state = {
    user: null,
    permissions: [],
    resource: null,
    page: 1,
    totalPages: 0,
    requestId: 0
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (character) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[character];
    });
  }

  function hasPermission(resource, action) {
    const moduleName = resource === 'rendez-vous' ? 'rendez_vous' : resource;
    return state.permissions.some(function (permission) {
      return permission.module === moduleName && permission.action === action;
    });
  }

  function renderLogin(message) {
    root.innerHTML = `
      <main class="portal-auth-page">
        <section class="sges-card portal-auth-card" aria-labelledby="login-title">
          <div class="portal-brand">
            <img src="images/logo.svg" alt="">
            <span>SGES<small>Systeme de gestion des etablissements de sante</small></span>
          </div>
          <h1 id="login-title">Connexion professionnelle</h1>
          <p>Connectez-vous avec votre compte du personnel.</p>
          <div class="portal-message" role="status" aria-live="polite">
            ${message ? `<div class="sges-alert sges-alert-danger">${escapeHtml(message)}</div>` : ''}
          </div>
          <form class="portal-form" id="login-form">
            <div class="portal-field">
              <label class="sges-label" for="login-email">Adresse e-mail</label>
              <input class="sges-input" id="login-email" name="email" type="email" autocomplete="username" required>
            </div>
            <div class="portal-field">
              <label class="sges-label" for="login-password">Mot de passe</label>
              <input class="sges-input" id="login-password" name="password" type="password" autocomplete="current-password" required>
            </div>
            <button class="sges-btn sges-btn-primary" type="submit">Se connecter</button>
          </form>
        </section>
      </main>`;

    const form = root.querySelector('#login-form');
    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      const button = form.querySelector('button[type="submit"]');
      const email = form.elements.email.value.trim();
      const password = form.elements.password.value;
      button.disabled = true;
      button.textContent = 'Connexion...';

      try {
        await window.SgesApi.post('/api/v1/auth/login', { email: email, password: password });
        await loadProfile();
      } catch (error) {
        renderLogin(error.message || 'Connexion impossible.');
        const emailField = root.querySelector('#login-email');
        if (emailField) emailField.value = email;
      }
    });
  }

  function renderShell() {
    const allowedResources = Object.keys(resources).filter(function (resource) {
      return hasPermission(resource, 'view');
    });

    if (!allowedResources.includes(state.resource)) {
      state.resource = allowedResources[0] || null;
    }

    root.innerHTML = `
      <div class="portal-layout">
        <header class="portal-topbar">
          <a class="portal-brand" href="./" aria-label="SGES - accueil">
            <img src="images/logo.svg" alt="">
            <span>SGES<small>Back-office</small></span>
          </a>
          <div class="portal-account">
            <div class="portal-account-name">
              ${escapeHtml([state.user.prenom, state.user.nom].filter(Boolean).join(' '))}
              <small>${escapeHtml(state.user.role || '')}</small>
            </div>
            <button class="sges-btn sges-btn-secondary sges-btn-sm" type="button" id="logout-button">Deconnexion</button>
          </div>
        </header>
        <div class="portal-layout-body">
          <aside class="portal-sidebar" aria-label="Navigation principale">
            <p class="portal-sidebar-title">Gestion</p>
            <nav class="portal-nav">
              ${allowedResources.map(function (resource) {
                return `<button type="button" class="sges-btn portal-nav-item" data-resource="${resource}" aria-current="${state.resource === resource ? 'page' : 'false'}">${resources[resource].label}</button>`;
              }).join('')}
            </nav>
          </aside>
          <main class="portal-main" id="portal-main"></main>
        </div>
      </div>`;

    root.querySelectorAll('[data-resource]').forEach(function (button) {
      button.addEventListener('click', function () {
        state.resource = button.dataset.resource;
        state.page = 1;
        renderShell();
      });
    });
    root.querySelector('#logout-button').addEventListener('click', logout);

    if (state.resource) {
      loadResource();
    } else {
      root.querySelector('#portal-main').innerHTML = `
        <div class="sges-alert sges-alert-info">Aucun module disponible pour les permissions de ce compte.</div>`;
    }
  }

  function displayValue(record, key) {
    if (key === 'nom_complet') return [record.prenom, record.nom].filter(Boolean).join(' ');
    if (key === 'date_naissance' && record[key]) {
      const date = new Date(record[key] + 'T00:00:00');
      return Number.isNaN(date.getTime()) ? record[key] : date.toLocaleDateString('fr-FR');
    }
    if (key === 'role_id') return record[key] ? 'Role ' + record[key] : '';
    return record[key] == null ? '' : record[key];
  }

  async function loadResource() {
    const requestId = ++state.requestId;
    const resource = state.resource;
    const config = resources[resource];
    const main = root.querySelector('#portal-main');
    if (!main || !config) return;

    main.innerHTML = `
      <div class="portal-page-heading">
        <h1>${config.label}</h1>
        <p>${config.description}</p>
      </div>
      <div class="sges-alert sges-alert-info" role="status">Chargement des donnees...</div>`;

    try {
      const response = await window.SgesApi.get('/api/v1/' + resource + '?page=' + state.page + '&limit=' + pageSize);
      if (requestId !== state.requestId) return;
      const records = Array.isArray(response.data) ? response.data : [];
      const meta = response.meta || { page: state.page, pages: 0, total: records.length };
      state.totalPages = Number(meta.pages) || 0;
      renderResource(resource, records, meta);
    } catch (error) {
      if (requestId !== state.requestId) return;
      main.innerHTML = `
        <div class="portal-page-heading">
          <h1>${config.label}</h1>
          <p>${config.description}</p>
        </div>
        <div class="sges-alert sges-alert-danger" role="alert">${escapeHtml(error.message || 'Chargement impossible.')}</div>`;
    }
  }

  function renderResource(resource, records, meta) {
    const config = resources[resource];
    const main = root.querySelector('#portal-main');
    const rows = records.map(function (record) {
      return `<tr>${config.columns.map(function (column) {
        const value = displayValue(record, column[0]);
        return `<td data-label="${escapeHtml(column[1])}">${escapeHtml(value)}</td>`;
      }).join('')}</tr>`;
    }).join('');
    const page = Number(meta.page) || state.page;
    const pages = Number(meta.pages) || 0;
    const total = Number(meta.total) || 0;

    main.innerHTML = `
      <div class="portal-page-heading">
        <h1>${config.label}</h1>
        <p>${config.description}</p>
      </div>
      <section class="sges-card portal-card" aria-label="${config.label}">
        <div class="sges-card-header">
          <strong>${total} resultat${total > 1 ? 's' : ''}</strong>
        </div>
        <div class="portal-table-wrap">
          <table class="sges-table">
            <thead><tr>${config.columns.map(function (column) {
              return `<th scope="col">${escapeHtml(column[1])}</th>`;
            }).join('')}</tr></thead>
            <tbody>${rows || `<tr class="sges-ligne-pleine"><td colspan="${config.columns.length}"><div class="portal-empty">Aucune donnee a afficher.</div></td></tr>`}</tbody>
          </table>
        </div>
        <div class="portal-pagination">
          <button type="button" class="sges-btn sges-btn-secondary sges-btn-sm" id="previous-page" ${page <= 1 ? 'disabled' : ''}>Precedent</button>
          <span class="portal-pagination-status">Page ${page} sur ${Math.max(pages, 1)}</span>
          <button type="button" class="sges-btn sges-btn-secondary sges-btn-sm" id="next-page" ${page >= pages ? 'disabled' : ''}>Suivant</button>
        </div>
      </section>`;

    main.querySelector('#previous-page').addEventListener('click', function () {
      if (state.page > 1) {
        state.page -= 1;
        loadResource();
      }
    });
    main.querySelector('#next-page').addEventListener('click', function () {
      if (state.page < state.totalPages) {
        state.page += 1;
        loadResource();
      }
    });
  }

  async function loadProfile() {
    const response = await window.SgesApi.get('/api/v1/auth/profile');
    state.user = response.data && response.data.utilisateur;
    state.permissions = response.data && Array.isArray(response.data.permissions)
      ? response.data.permissions
      : [];
    if (!state.user) {
      throw new Error('Profil utilisateur indisponible.');
    }
    renderShell();
  }

  async function logout() {
    const button = root.querySelector('#logout-button');
    button.disabled = true;
    try {
      await window.SgesApi.post('/api/v1/auth/logout', {});
      sessionStorage.removeItem('sges_csrf_token');
      state.user = null;
      state.permissions = [];
      renderLogin('');
    } catch (error) {
      button.disabled = false;
      const main = root.querySelector('#portal-main');
      if (main) {
        const message = document.createElement('div');
        message.className = 'sges-alert sges-alert-danger portal-message';
        message.setAttribute('role', 'alert');
        message.textContent = error.message || 'Deconnexion impossible.';
        main.prepend(message);
      }
    }
  }

  window.addEventListener('sges:unauthorized', function () {
    sessionStorage.removeItem('sges_csrf_token');
    state.user = null;
    state.permissions = [];
    renderLogin('Votre session a expire. Veuillez vous reconnecter.');
  });

  root.innerHTML = '<main class="portal-auth-page"><p role="status">Chargement de votre session...</p></main>';
  window.SgesApi.get('/api/v1/auth/csrf').then(loadProfile).catch(function (error) {
    renderLogin(error.status === 401 ? '' : error.message);
  });
})();
