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
    realm: null,
    user: null,
    patient: null,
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

  function renderLogin(errorMessage) {
    root.innerHTML = `
      <main class="portal-auth-page">
        <section class="sges-card portal-auth-card" aria-labelledby="login-title">
          <div class="portal-brand">
            <img src="images/logo.svg" alt="">
            <span>CHU Novacare<small>Espace sécurisé</small></span>
          </div>
          <h1 id="login-title">Connexion</h1>
          <p>Patients et professionnels de santé : connectez-vous avec l’adresse e-mail et le mot de passe de votre compte.</p>
          ${errorMessage ? `<div class="sges-alert sges-alert-danger portal-message" role="alert">${escapeHtml(errorMessage)}</div>` : ''}
          <form id="login-form" class="portal-form">
            <label class="portal-field" for="login-email">
              <span>Adresse e-mail</span>
              <input class="sges-input" id="login-email" name="email" type="email" autocomplete="username" required>
            </label>
            <label class="portal-field" for="login-password">
              <span>Mot de passe</span>
              <input class="sges-input" id="login-password" name="password" type="password" autocomplete="current-password" required>
            </label>
            <button class="sges-btn sges-btn-primary" id="login-submit" type="submit">Se connecter</button>
          </form>
        </section>
      </main>`;

    root.querySelector('#login-form').addEventListener('submit', signIn);
  }

  async function signIn(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('#login-submit');
    const formData = new FormData(form);
    button.disabled = true;

    try {
      await window.SgesApi.post('/api/v1/auth/login', {
        email: formData.get('email'),
        password: formData.get('password')
      });
      await loadProfile();
    } catch (error) {
      renderLogin(error.message || 'Connexion impossible.');
    }

    if (button.isConnected) {
      button.disabled = false;
    }
  }

  function renderShell() {
    const allowedResources = Object.keys(resources).filter(function (resource) {
      return hasPermission(resource, 'view');
    });

    if (!allowedResources.includes(state.resource)) {
      state.resource = allowedResources[0] || null;
    }

    function renderPatientShell() {
      root.innerHTML = `
        <main class="portal-auth-page">
          <section class="sges-card portal-auth-card" aria-labelledby="patient-title">
            <div class="portal-brand">
              <img src="images/logo.svg" alt="">
              <span>CHU Novacare<small>Espace patient</small></span>
            </div>
            <h1 id="patient-title">Bonjour ${escapeHtml([state.patient.prenom, state.patient.nom].filter(Boolean).join(' '))}</h1>
            <p>Vous êtes connecté à votre espace patient.</p>
            <div class="sges-alert sges-alert-info" role="status">
              Les rendez-vous, consultations et résultats ne sont pas encore disponibles dans l’espace patient Netlify.
            </div>
            <div class="portal-patient-account">
              <strong>Adresse e-mail</strong>
              <span>${escapeHtml(state.patient.email || '')}</span>
              ${state.patient.numero_patient ? `<strong>Numéro patient</strong><span>${escapeHtml(state.patient.numero_patient)}</span>` : ''}
            </div>
            <div class="portal-patient-actions">
              <a class="sges-btn sges-btn-secondary" href="./">Retour à l’accueil</a>
              <button class="sges-btn sges-btn-primary" type="button" id="logout-button">Se déconnecter</button>
            </div>
          </section>
        </main>`;
      root.querySelector('#logout-button').addEventListener('click', logout);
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
    state.realm = response.data && response.data.realm;
    state.permissions = response.data && Array.isArray(response.data.permissions)
      ? response.data.permissions
      : [];

    if (state.realm === 'patient') {
      state.patient = response.data && response.data.patient;
      state.user = null;
      if (!state.patient) {
        throw new Error('Profil patient indisponible.');
      }
      renderPatientShell();
      return;
    }

    state.user = response.data && response.data.utilisateur;
    state.patient = null;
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
      state.realm = null;
      state.user = null;
      state.patient = null;
      state.permissions = [];
      renderLogin();
    } catch (error) {
      button.disabled = false;
      const main = root.querySelector('#portal-main') || root.querySelector('.portal-auth-card');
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
    state.realm = null;
    state.user = null;
    state.patient = null;
    state.permissions = [];
    renderLogin('Votre session a expiré. Veuillez vous reconnecter.');
  });

  renderLogin();
  window.SgesApi.get('/api/v1/auth/csrf').then(loadProfile).catch(function (error) {
    if (error.status !== 401) {
      renderLogin(error.message || 'Impossible de charger votre session.');
    }
  });
})();
