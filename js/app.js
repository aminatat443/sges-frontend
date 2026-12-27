document.addEventListener('DOMContentLoaded', function () {
    // Bascule clair/sombre (le theme est applique avant le rendu par le script du <head>)
    var themeToggle = document.getElementById('sges-theme-toggle');

    if (themeToggle) {
        themeToggle.addEventListener('click', function () {
            var racine = document.documentElement;
            var sombre = racine.getAttribute('data-theme') === 'dark';
            if (sombre) {
                racine.removeAttribute('data-theme');
            } else {
                racine.setAttribute('data-theme', 'dark');
            }
            try { localStorage.setItem('sges-theme', sombre ? 'clair' : 'dark'); } catch (e) { /* ignore */ }
        });
    }

    // Fleche "retour" de la topbar : visible seulement si l'on arrive d'une autre page de SGES
    // (referent de meme origine et sous le meme prefixe d'application). Un clic revient a la
    // page precedente ; sans historique exploitable, on ouvre directement le referent.
    var boutonRetour = document.getElementById('sges-retour');

    if (boutonRetour) {
        // Eviter deux retours en meme temps : si la page a deja un lien de retour contextuel
        // (.sges-lien-retour, ex. "Dossier patient"), on n'affiche pas le bouton "Retour"
        // generique de la topbar - le lien contextuel, plus explicite, prime.
        var aLienRetourContextuel = document.querySelector('.sges-lien-retour') !== null;
        var baseAppli = window.location.origin + (boutonRetour.getAttribute('data-app-base') || '');
        var referent = document.referrer;
        var pageCourante = window.location.href.split('#')[0];

        if (!aLienRetourContextuel && referent && referent.indexOf(baseAppli) === 0 && referent.split('#')[0] !== pageCourante) {
            boutonRetour.hidden = false;
            boutonRetour.addEventListener('click', function () {
                if (window.history.length > 1) { window.history.back(); }
                else { window.location.href = referent; }
            });
        }
    }

    // Compteurs animes des cartes statistiques ([data-compter], respecte prefers-reduced-motion)
    var mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    document.querySelectorAll('[data-compter]').forEach(function (element) {
        var cible = parseInt(element.getAttribute('data-compter'), 10);

        if (isNaN(cible) || mouvementReduit || cible === 0) {
            return;
        }

        var debut = null;
        var duree = 600;

        var etape = function (horodatage) {
            if (debut === null) { debut = horodatage; }
            var progression = Math.min((horodatage - debut) / duree, 1);
            // ease-out cubique : demarre vite, se pose en douceur
            var facteur = 1 - Math.pow(1 - progression, 3);
            element.textContent = String(Math.round(cible * facteur));
            if (progression < 1) { window.requestAnimationFrame(etape); }
        };

        element.textContent = '0';
        window.requestAnimationFrame(etape);
    });

    // Tableaux responsives (tablette/telephone) : sous 992px, chaque tableau .sges-table
    // devient une pile de cartes lisibles (mise en forme dans app.css). On recopie ici
    // l'intitule de chaque colonne (thead) dans les cellules correspondantes via data-label,
    // pour que chaque valeur reste identifiable sans ligne d'en-tete. S'applique a TOUS les
    // tableaux du Design System sans modifier les vues.
    document.querySelectorAll('table.sges-table:not(.sges-no-stack)').forEach(function (tableau) {
        var entetes = tableau.querySelectorAll('thead > tr > th');
        if (entetes.length === 0) { return; }

        var libelles = Array.prototype.map.call(entetes, function (th) {
            return (th.textContent || '').replace(/\s+/g, ' ').trim();
        });

        tableau.querySelectorAll('tbody > tr').forEach(function (ligne) {
            var cellules = ligne.children;
            // Ligne pleine largeur (etat vide fusionne via colspan) : aucune etiquette.
            if (cellules.length === 1 && cellules[0].hasAttribute('colspan')) {
                ligne.classList.add('sges-ligne-pleine');
                return;
            }
            Array.prototype.forEach.call(cellules, function (cellule, index) {
                if (cellule.hasAttribute('data-label')) { return; }
                var libelle = libelles[index];
                if (libelle) { cellule.setAttribute('data-label', libelle); }
            });
        });
    });

    // Recherche / filtre en temps reel des tableaux : un champ [data-sges-filtre] filtre les
    // lignes du tableau cible (selecteur CSS dans l'attribut, sinon le 1er .sges-table du meme
    // conteneur) au fil de la frappe, sans recharger la page. Insensible a la casse et aux accents.
    var normaliserRecherche = function (texte) {
        return (texte || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    };

    document.querySelectorAll('[data-sges-filtre]').forEach(function (champ) {
        var selecteur = champ.getAttribute('data-sges-filtre');
        var tableau = selecteur ? document.querySelector(selecteur) : null;
        if (!tableau) {
            var portee = champ.closest('.sges-card, form, .sges-filtres') || document;
            tableau = portee.querySelector('.sges-table') || document.querySelector('.sges-table');
        }
        if (!tableau) { return; }
        var corps = tableau.querySelector('tbody');
        if (!corps) { return; }

        var filtrer = function () {
            var requete = normaliserRecherche(champ.value.trim());
            var lignes = corps.querySelectorAll(':scope > tr');
            var visibles = 0;
            lignes.forEach(function (ligne) {
                if (ligne.hasAttribute('data-sges-filtre-vide') || ligne.classList.contains('sges-ligne-pleine')) { return; }
                var correspond = requete === '' || normaliserRecherche(ligne.textContent).indexOf(requete) !== -1;
                ligne.style.display = correspond ? '' : 'none';
                if (correspond) { visibles++; }
            });
            // Ligne "aucun resultat" (creee a la demande)
            var ligneVide = corps.querySelector('tr[data-sges-filtre-vide]');
            if (visibles === 0 && requete !== '') {
                if (!ligneVide) {
                    var nbColonnes = tableau.querySelectorAll('thead th').length || 1;
                    ligneVide = document.createElement('tr');
                    ligneVide.setAttribute('data-sges-filtre-vide', '');
                    var cellule = document.createElement('td');
                    cellule.setAttribute('colspan', String(nbColonnes));
                    cellule.style.cssText = 'text-align:center;padding:26px;color:var(--sges-text-muted);';
                    cellule.textContent = 'Aucun resultat pour cette recherche.';
                    ligneVide.appendChild(cellule);
                    corps.appendChild(ligneVide);
                }
                ligneVide.style.display = '';
            } else if (ligneVide) {
                ligneVide.style.display = 'none';
            }
        };

        champ.addEventListener('input', filtrer);
    });

    // Recherche temps reel AUTOMATIQUE dans tout SGES : chaque tableau de liste (au moins 3 lignes,
    // avec en-tete) recoit une barre de recherche injectee au-dessus, sauf s'il est deja couvert par
    // un champ [data-sges-filtre] existant, s'il est dans une modale, ou s'il a l'attribut data-no-filtre.
    (function () {
        var normaliser = function (t) { return (t || '').toString().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };

        // Regle uniforme SGES : aucune recherche/filtre ne doit rester dans l'ENTETE d'une carte de
        // tableau. On deplace toute recherche trouvee dans un .sges-card-header vers un bloc separe
        // AU-DESSUS de la carte (les ecouteurs restent attaches : on deplace le noeud, on ne le recree pas).
        document.querySelectorAll('.sges-card-header .sges-recherche-table').forEach(function (rech) {
            var carte = rech.closest('.sges-card');
            if (!carte || !carte.parentNode) { return; }
            var tableau = carte.querySelector('table.sges-table');
            if (tableau) { tableau.setAttribute('data-no-filtre', ''); } // la recherche deplacee gere deja ce tableau
            var bloc = document.createElement('div');
            bloc.className = 'sges-card sges-recherche-bloc';
            bloc.setAttribute('role', 'search');
            bloc.style.cssText = 'padding:14px 18px;margin-bottom:16px;';
            rech.style.margin = '0';
            rech.style.maxWidth = '360px';
            bloc.appendChild(rech);
            carte.parentNode.insertBefore(bloc, carte);
        });

        var couverts = [];
        document.querySelectorAll('[data-sges-filtre]').forEach(function (champ) {
            var sel = champ.getAttribute('data-sges-filtre');
            var portee = champ.closest('.sges-card, form, .sges-filtres') || document;
            var t = sel ? document.querySelector(sel) : (portee.querySelector('.sges-table') || document.querySelector('.sges-table'));
            if (t) { couverts.push(t); }
        });
        var icone = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>';

        document.querySelectorAll('table.sges-table').forEach(function (tableau) {
            if (couverts.indexOf(tableau) !== -1) { return; }
            if (tableau.closest('.modal') || tableau.closest('[data-no-filtre]') || tableau.hasAttribute('data-no-filtre')) { return; }

            // Pas de double recherche : si une carte de filtres/recherche precede deja ce tableau
            // (filtre serveur : Recherche + Statut + Date...), on n'injecte pas de seconde barre.
            var carteTable = tableau.closest('.sges-card');
            if (carteTable) {
                var frere = carteTable.previousElementSibling;
                while (frere) {
                    if (frere.nodeType === 1 && !frere.classList.contains('sges-recherche-bloc')
                        && (frere.classList.contains('sges-filtres') || frere.querySelector('input[type="search"], input[name="q"]'))) {
                        return;
                    }
                    frere = frere.previousElementSibling;
                }
            }

            var corps = tableau.querySelector('tbody');
            if (!corps || !tableau.querySelector('thead')) { return; }
            var lignesData = Array.prototype.filter.call(corps.querySelectorAll(':scope > tr'), function (tr) {
                return !tr.hasAttribute('data-sges-filtre-vide') && tr.querySelectorAll('td').length > 1;
            });
            if (lignesData.length < 3) { return; }

            // La recherche est placee dans un BLOC SEPARE, AU-DESSUS de la carte du tableau (jamais dans
            // l'entete ni dans la carte du tableau) - regle uniforme a tout le systeme.
            var barre = document.createElement('div');
            barre.className = 'sges-card sges-recherche-bloc';
            barre.setAttribute('role', 'search');
            barre.style.cssText = 'padding:14px 18px;margin-bottom:16px;';
            barre.innerHTML = '<div class="sges-recherche-table" style="max-width:340px;margin:0;">' + icone + '<input type="search" placeholder="Rechercher dans la liste..." aria-label="Rechercher dans la liste" autocomplete="off"></div>';
            var ancre = tableau.closest('.sges-card') || tableau.closest('.table-responsive') || tableau;
            ancre.parentNode.insertBefore(barre, ancre);

            var champ = barre.querySelector('input');
            champ.addEventListener('input', function () {
                var requete = normaliser(champ.value.trim());
                var visibles = 0;
                corps.querySelectorAll(':scope > tr').forEach(function (ligne) {
                    if (ligne.hasAttribute('data-sges-filtre-vide') || ligne.classList.contains('sges-ligne-pleine')) { return; }
                    var ok = requete === '' || normaliser(ligne.textContent).indexOf(requete) !== -1;
                    ligne.style.display = ok ? '' : 'none';
                    if (ok) { visibles++; }
                });
                var vide = corps.querySelector('tr[data-sges-filtre-vide]');
                if (visibles === 0 && requete !== '') {
                    if (!vide) {
                        var nc = tableau.querySelectorAll('thead th').length || 1;
                        vide = document.createElement('tr');
                        vide.setAttribute('data-sges-filtre-vide', '');
                        var td = document.createElement('td');
                        td.setAttribute('colspan', String(nc));
                        td.style.cssText = 'text-align:center;padding:26px;color:var(--sges-text-muted);';
                        td.textContent = 'Aucun resultat pour cette recherche.';
                        vide.appendChild(td);
                        corps.appendChild(vide);
                    }
                    vide.style.display = '';
                } else if (vide) { vide.style.display = 'none'; }
            });
        });
    })();

    // Filtres serveur en TEMPS REEL (tout le systeme) : les cartes de filtres (formulaires GET
    // `.sges-filtres`) s'appliquent automatiquement - a la frappe pour le texte (debounce), au
    // changement pour les listes/dates - sans bouton. Les boutons « Filtrer » / « Reinitialiser » sont
    // masques (vider un champ relance la recherche). Le champ de recherche reprend le focus apres
    // rechargement pour permettre de continuer a taper.
    (function () {
        document.querySelectorAll('form.sges-filtres').forEach(function (form) {
            var methode = (form.getAttribute('method') || 'get').toLowerCase();
            if (methode !== 'get') { return; }

            var minuteur;
            var relancer = function (delai) {
                clearTimeout(minuteur);
                minuteur = setTimeout(function () {
                    if (typeof form.requestSubmit === 'function') { form.requestSubmit(); } else { form.submit(); }
                }, delai);
            };

            form.querySelectorAll('input, select').forEach(function (champ) {
                if (champ.type === 'hidden' || champ.type === 'submit' || champ.type === 'button') { return; }
                if (champ.tagName === 'SELECT' || champ.type === 'date') {
                    champ.addEventListener('change', function () { relancer(0); });
                } else {
                    champ.addEventListener('input', function () { relancer(450); });
                }
            });

            // Masquer les boutons du formulaire de filtres (Filtrer / Reinitialiser) : filtre automatique.
            form.querySelectorAll('button[type="submit"], button:not([type]), .sges-btn').forEach(function (b) {
                b.style.display = 'none';
            });

            // Reprendre le focus sur la recherche apres rechargement, curseur en fin de champ.
            var rech = form.querySelector('input[name="q"], input[type="search"]');
            if (rech && rech.value) {
                rech.focus();
                var valeur = rech.value;
                rech.value = '';
                rech.value = valeur;
            }
        });
    })();

    // Panneau de notifications flottant (navbar, facon GitHub/Linear)
    var notif = document.getElementById('sges-notif');

    if (notif) {
        var notifBouton = document.getElementById('sges-notif-bouton');
        var fermerNotif = function () {
            notif.classList.remove('ouvert');
            notifBouton.setAttribute('aria-expanded', 'false');
        };

        notifBouton.addEventListener('click', function (event) {
            event.stopPropagation();
            var ouvert = notif.classList.toggle('ouvert');
            notifBouton.setAttribute('aria-expanded', ouvert ? 'true' : 'false');

            // Ouvrir le panneau = lire ses notifications : on marque tout lu (le compteur/badge retombe
            // a zero) des l'ouverture, s'il reste des non lues.
            if (ouvert) {
                var urlMarquer = notif.getAttribute('data-marquer-lu-url');
                var csrfN = notif.getAttribute('data-csrf');
                var point = notif.querySelector('.sges-point-notif');
                var badgeCompteur = notif.querySelector('.sges-badge-compteur');
                var aNonLues = (point && point.style.display !== 'none') || (badgeCompteur && badgeCompteur.style.display !== 'none');
                if (urlMarquer && csrfN && aNonLues) {
                    fetch(urlMarquer, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: '_csrf=' + encodeURIComponent(csrfN),
                        keepalive: true
                    }).catch(function () { /* silencieux */ });
                    if (point) { point.style.display = 'none'; }
                    if (badgeCompteur) { badgeCompteur.style.display = 'none'; }
                    var navBadge = document.querySelector('.sges-nav-badge');
                    if (navBadge) { navBadge.style.display = 'none'; }
                }
            }
        });

        document.addEventListener('click', function (event) {
            if (!notif.contains(event.target)) { fermerNotif(); }
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') { fermerNotif(); }
        });

        // Filtres Toutes / Non lues
        notif.querySelectorAll('[data-notif-filtre]').forEach(function (bouton) {
            bouton.addEventListener('click', function () {
                notif.querySelectorAll('[data-notif-filtre]').forEach(function (b) {
                    b.classList.toggle('actif', b === bouton);
                });
                var filtre = bouton.getAttribute('data-notif-filtre');
                notif.querySelectorAll('.sges-notif-item').forEach(function (item) {
                    item.hidden = filtre === 'non-lues' && item.getAttribute('data-notif-statut') !== 'non-lue';
                });
            });
        });
    }

    // Menus deroulants generiques ([data-sges-dropdown-bouton] dans un .sges-dropdown).
    // Le menu s'ouvre en position fixe (calculee ici) afin d'echapper au conteneur a
    // defilement horizontal du tableau (.table-responsive) sans jamais etre rogne.
    var reinitialiserMenu = function (menu) {
        if (menu) { menu.style.position = ''; menu.style.top = ''; menu.style.left = ''; menu.style.right = ''; }
    };

    var fermerMenusDeroulants = function () {
        document.querySelectorAll('.sges-dropdown.ouvert').forEach(function (dropdown) {
            dropdown.classList.remove('ouvert');
            var bouton = dropdown.querySelector('[data-sges-dropdown-bouton]');
            if (bouton) { bouton.setAttribute('aria-expanded', 'false'); }
            reinitialiserMenu(dropdown.querySelector('.sges-dropdown-menu'));
        });
    };

    var positionnerMenuDeroulant = function (dropdown) {
        var bouton = dropdown.querySelector('[data-sges-dropdown-bouton]');
        var menu = dropdown.querySelector('.sges-dropdown-menu');
        if (!bouton || !menu) { return; }
        menu.style.position = 'fixed';
        menu.style.right = 'auto';
        var rect = bouton.getBoundingClientRect();
        var largeur = menu.offsetWidth;
        var hauteur = menu.offsetHeight;
        // Aligne le bord droit du menu sous le bouton, borne dans la fenetre.
        var gauche = Math.min(rect.right - largeur, window.innerWidth - largeur - 8);
        if (gauche < 8) { gauche = 8; }
        // Ouvre vers le bas, ou vers le haut si la place manque.
        var haut = rect.bottom + 6;
        if (haut + hauteur > window.innerHeight - 8 && rect.top - hauteur - 6 > 8) {
            haut = rect.top - hauteur - 6;
        }
        menu.style.left = gauche + 'px';
        menu.style.top = haut + 'px';
    };

    document.querySelectorAll('[data-sges-dropdown-bouton]').forEach(function (bouton) {
        bouton.addEventListener('click', function (event) {
            event.stopPropagation();
            var dropdown = bouton.closest('.sges-dropdown');
            if (!dropdown) { return; }
            var etaitOuvert = dropdown.classList.contains('ouvert');
            fermerMenusDeroulants();
            if (!etaitOuvert) {
                dropdown.classList.add('ouvert');
                bouton.setAttribute('aria-expanded', 'true');
                positionnerMenuDeroulant(dropdown);
            }
        });
    });

    document.addEventListener('click', function (event) {
        if (!event.target.closest('.sges-dropdown')) { fermerMenusDeroulants(); }
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') { fermerMenusDeroulants(); }
    });

    // Un menu en position fixe ne suit pas le defilement : on le referme alors (capture pour
    // attraper aussi le defilement des conteneurs de tableau), de meme au redimensionnement.
    window.addEventListener('scroll', fermerMenusDeroulants, true);
    window.addEventListener('resize', fermerMenusDeroulants);

    // Selectionner une entree du menu le referme (le formulaire se soumet / la modale s'ouvre par-dessus)
    document.querySelectorAll('.sges-dropdown-menu').forEach(function (menu) {
        menu.addEventListener('click', function () {
            var dropdown = menu.closest('.sges-dropdown');
            if (dropdown) { dropdown.classList.remove('ouvert'); reinitialiserMenu(menu); }
        });
    });

    // Sidebar escamotable (mobile, DS 5.1)
    var shell = document.getElementById('sges-shell');
    var burger = document.getElementById('sges-burger');
    var overlay = document.getElementById('sges-sidebar-overlay');

    if (shell && burger) {
        burger.addEventListener('click', function () {
            shell.classList.toggle('sidebar-ouverte');
        });
    }

    if (shell && overlay) {
        overlay.addEventListener('click', function () {
            shell.classList.remove('sidebar-ouverte');
        });
    }

    // Ombre discrete de la topbar au defilement
    var topbar = document.querySelector('.sges-topbar');

    if (topbar) {
        var majOmbreTopbar = function () {
            topbar.classList.toggle('est-defilee', window.scrollY > 0);
        };
        window.addEventListener('scroll', majOmbreTopbar, { passive: true });
        majOmbreTopbar();
    }

    // Menu profil deroulant (charte §3 - profil utilisateur)
    var profil = document.getElementById('sges-profil');

    if (profil) {
        var profilBouton = profil.querySelector('.sges-profil-bouton');
        var fermerProfil = function () {
            profil.classList.remove('ouvert');
            profilBouton.setAttribute('aria-expanded', 'false');
        };

        profilBouton.addEventListener('click', function (event) {
            event.stopPropagation();
            var ouvert = profil.classList.toggle('ouvert');
            profilBouton.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
        });

        document.addEventListener('click', function (event) {
            if (!profil.contains(event.target)) {
                fermerProfil();
            }
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') {
                fermerProfil();
            }
        });
    }

    // Drawer / panneau lateral (charte §3) :
    // [data-sges-drawer="#id"] ouvre le drawer cible, [data-sges-drawer-fermer] le ferme.
    document.querySelectorAll('[data-sges-drawer]').forEach(function (declencheur) {
        declencheur.addEventListener('click', function () {
            var drawer = document.querySelector(declencheur.getAttribute('data-sges-drawer'));
            if (drawer) {
                drawer.classList.add('ouvert');
                drawer.setAttribute('aria-hidden', 'false');
                document.body.style.overflow = 'hidden';
            }
        });
    });

    var fermerDrawer = function (drawer) {
        drawer.classList.remove('ouvert');
        drawer.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    };

    document.querySelectorAll('.sges-drawer').forEach(function (drawer) {
        drawer.querySelectorAll('[data-sges-drawer-fermer]').forEach(function (bouton) {
            bouton.addEventListener('click', function () { fermerDrawer(drawer); });
        });
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
            document.querySelectorAll('.sges-drawer.ouvert').forEach(fermerDrawer);
        }
    });

    // Palette de commandes Ctrl+K (charte : navigation rapide)
    var palette = document.getElementById('sges-palette');

    if (palette) {
        var paletteInput = document.getElementById('sges-palette-input');
        var paletteVide = document.getElementById('sges-palette-vide');
        var actionPatient = document.getElementById('sges-palette-action-patient');
        var termePatient = document.getElementById('sges-palette-terme');
        var actionPatientBase = actionPatient ? actionPatient.getAttribute('href') : null;
        var indexSelection = 0;

        var itemsVisibles = function () {
            return Array.prototype.filter.call(
                palette.querySelectorAll('.sges-palette-item'),
                function (item) { return !item.hidden; }
            );
        };

        var majSelection = function () {
            var items = itemsVisibles();
            if (indexSelection >= items.length) { indexSelection = 0; }
            if (indexSelection < 0) { indexSelection = items.length - 1; }
            items.forEach(function (item, i) {
                item.classList.toggle('selectionne', i === indexSelection);
                if (i === indexSelection) { item.scrollIntoView({ block: 'nearest' }); }
            });
        };

        var filtrerPalette = function () {
            var terme = paletteInput.value.trim().toLowerCase();
            palette.querySelectorAll('.sges-palette-item[data-libelle]').forEach(function (item) {
                item.hidden = terme !== '' && item.getAttribute('data-libelle').indexOf(terme) === -1;
            });
            if (actionPatient) {
                actionPatient.hidden = terme === '';
                if (terme !== '') {
                    termePatient.textContent = paletteInput.value.trim();
                    actionPatient.setAttribute('href', actionPatientBase + '?q=' + encodeURIComponent(paletteInput.value.trim()));
                }
            }
            paletteVide.hidden = itemsVisibles().length > 0;
            indexSelection = 0;
            majSelection();
        };

        var ouvrirPalette = function () {
            palette.hidden = false;
            // Reflow force pour que la transition d'ouverture parte de l'etat masque.
            void palette.offsetHeight;
            palette.classList.add('ouverte');
            palette.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            paletteInput.value = '';
            filtrerPalette();
            // Focus differe : la palette a une transition d'ouverture, un focus immediat n'est pas
            // toujours pris. On force le focus au frame suivant pour que la saisie ET les fleches
            // (haut/bas/entree, geres sur le keydown de l'input) marchent sans clic prealable.
            requestAnimationFrame(function () { paletteInput.focus(); });
            setTimeout(function () { paletteInput.focus(); }, 60);
        };

        var fermerPalette = function () {
            palette.classList.remove('ouverte');
            palette.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
            window.setTimeout(function () {
                if (!palette.classList.contains('ouverte')) {
                    palette.hidden = true;
                }
            }, 160);
        };

        document.addEventListener('keydown', function (event) {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                if (palette.classList.contains('ouverte')) { fermerPalette(); } else { ouvrirPalette(); }
            }
            // "/" ouvre aussi la palette (hors champs de saisie)
            if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) {
                var cible = event.target;
                var enSaisie = cible.tagName === 'INPUT' || cible.tagName === 'TEXTAREA'
                    || cible.tagName === 'SELECT' || cible.isContentEditable;
                if (!enSaisie && !palette.classList.contains('ouverte')) {
                    event.preventDefault();
                    ouvrirPalette();
                }
            }
            if (event.key === 'Escape' && palette.classList.contains('ouverte')) {
                fermerPalette();
            }
            // Filet de securite : si la palette est ouverte mais que le focus n'est pas (encore) sur
            // son champ, les fleches et Entree fonctionnent quand meme (sans clic prealable). Quand le
            // champ a le focus, c'est son propre handler qui s'en charge (on evite le double traitement).
            if (palette.classList.contains('ouverte') && event.target !== paletteInput) {
                if (event.key === 'ArrowDown') { event.preventDefault(); indexSelection++; majSelection(); }
                else if (event.key === 'ArrowUp') { event.preventDefault(); indexSelection--; majSelection(); }
                else if (event.key === 'Enter') {
                    event.preventDefault();
                    var itemsNav = itemsVisibles();
                    if (itemsNav[indexSelection]) { itemsNav[indexSelection].click(); }
                }
            }
        });

        var raccourci = document.getElementById('sges-raccourci-palette');
        if (raccourci) {
            raccourci.addEventListener('click', function (event) {
                event.preventDefault();
                ouvrirPalette();
            });
        }

        palette.querySelector('.sges-palette-overlay').addEventListener('click', fermerPalette);
        paletteInput.addEventListener('input', filtrerPalette);

        paletteInput.addEventListener('keydown', function (event) {
            if (event.key === 'ArrowDown') { event.preventDefault(); indexSelection++; majSelection(); }
            if (event.key === 'ArrowUp') { event.preventDefault(); indexSelection--; majSelection(); }
            if (event.key === 'Enter') {
                event.preventDefault();
                var items = itemsVisibles();
                if (items[indexSelection]) { items[indexSelection].click(); }
            }
        });

        palette.querySelectorAll('.sges-palette-item').forEach(function (item) {
            item.addEventListener('mousemove', function () {
                var items = itemsVisibles();
                indexSelection = items.indexOf(item);
                majSelection();
            });
        });
    }

    // Navigation instantanee : prechargement des pages au survol des liens internes.
    // Les pages GET du SGES sont sans effet de bord (les actions passent par POST),
    // le prechargement est donc sans risque et rend la navigation quasi immediate.
    var liensPrecharges = new Set();

    document.addEventListener('pointerover', function (event) {
        var lien = event.target.closest('a[href]');

        if (!lien || lien.origin !== window.location.origin) {
            return;
        }

        var href = lien.href.split('#')[0];

        if (href === '' || liensPrecharges.has(href) || href === window.location.href.split('#')[0]) {
            return;
        }

        liensPrecharges.add(href);
        var prefetch = document.createElement('link');
        prefetch.rel = 'prefetch';
        prefetch.href = href;
        document.head.appendChild(prefetch);
    }, { passive: true });

    // Modale de confirmation obligatoire (CLAUDE.md §21)
    var modal = document.getElementById('modal-confirmation');

    if (!modal) {
        return;
    }

    modal.addEventListener('show.bs.modal', function (event) {
        var trigger = event.relatedTarget;
        var form = document.getElementById('modal-confirmation-form');
        var messageEl = document.getElementById('modal-confirmation-message');
        var motifWrapper = document.getElementById('modal-confirmation-motif-wrapper');
        var motifInput = document.getElementById('modal-confirmation-motif');
        var requiertMotif = trigger.getAttribute('data-requiert-motif') === '1';

        form.setAttribute('action', trigger.getAttribute('data-action'));
        messageEl.textContent = trigger.getAttribute('data-message');

        // Page de retour optionnelle apres l'action (ex. rester sur le dashboard).
        var retourEl = document.getElementById('modal-confirmation-retour');
        if (retourEl) { retourEl.value = trigger.getAttribute('data-retour') || ''; }

        motifWrapper.classList.toggle('d-none', !requiertMotif);
        motifInput.required = requiertMotif;
        motifInput.value = '';
    });
});

// Combobox de recherche en temps reel ([data-combo]) : filtre une liste d'options au fur et a
// mesure de la frappe (accent-insensible), affiche le resultat direct sans bouton, et renseigne
// un champ cache (l'id) au clic. Reutilisable (patients, chirurgiens, examens...).
document.addEventListener('DOMContentLoaded', function () {
  var normaliser = function (t) { return (t || '').toString().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };

  document.querySelectorAll('[data-combo]').forEach(function (combo) {
    var champCache = combo.querySelector('input[type="hidden"]');
    var saisie = combo.querySelector('.sges-combo-input');
    var liste = combo.querySelector('.sges-combo-liste');
    if (!saisie || !liste) { return; }
    var options = Array.prototype.slice.call(liste.querySelectorAll('.sges-combo-option'));
    var vide = liste.querySelector('.sges-combo-vide');

    var filtrer = function () {
      var q = normaliser(saisie.value.trim());
      var visibles = 0;
      options.forEach(function (opt) {
        var ok = q === '' || normaliser(opt.getAttribute('data-label')).indexOf(q) !== -1;
        opt.hidden = !ok;
        if (ok) { visibles++; }
      });
      if (vide) { vide.hidden = visibles !== 0; }
    };
    var ouvrir = function () { liste.hidden = false; filtrer(); };
    var fermer = function () { liste.hidden = true; };

    saisie.addEventListener('focus', ouvrir);
    saisie.addEventListener('input', function () {
      liste.hidden = false;
      champCache.value = ''; // toute nouvelle frappe invalide la selection precedente
      filtrer();
    });
    options.forEach(function (opt) {
      opt.addEventListener('mousedown', function (e) {
        e.preventDefault();
        champCache.value = opt.getAttribute('data-value');
        saisie.value = opt.getAttribute('data-label');
        fermer();
      });
    });
    document.addEventListener('click', function (e) { if (!combo.contains(e.target)) { fermer(); } });
  });
});

// Bouton "retour" conditionnel (#22) : n'afficher les liens de retour que si l'utilisateur
// arrive reellement d'une autre page du site. En acces direct (nouvel onglet, favori, lien
// externe), le lien de retour est masque car il n'y a nulle part ou revenir dans l'historique.
document.addEventListener('DOMContentLoaded', function () {
    var liens = document.querySelectorAll('.sges-lien-retour');
    if (liens.length === 0) { return; }

    var vientDuSite = false;
    try {
        vientDuSite = !!document.referrer && new URL(document.referrer).origin === window.location.origin;
    } catch (e) {
        vientDuSite = false;
    }

    if (!vientDuSite) {
        liens.forEach(function (lien) { lien.style.display = 'none'; });
    }
});

// Notifications : lire une notification (clic sur un element du panneau) la marque comme lue -
// mise a jour immediate des compteurs (point navbar, badge du panneau, badge de la sidebar) sans
// recharger la page ; le POST /notifications/{id}/lire persiste le changement.
document.addEventListener('DOMContentLoaded', function () {
    var conteneur = document.getElementById('sges-notif');
    if (!conteneur) { return; }
    var csrf = conteneur.getAttribute('data-csrf') || '';

    function rafraichirCompteurs() {
        var restants = conteneur.querySelectorAll('.sges-notif-item[data-notif-statut="non-lue"]').length;
        var badge = conteneur.querySelector('.sges-badge-compteur');
        if (badge) { if (restants > 0) { badge.textContent = restants; } else { badge.style.display = 'none'; } }
        var point = conteneur.querySelector('.sges-point-notif');
        if (point && restants === 0) { point.style.display = 'none'; }
        var navBadge = document.querySelector('.sges-nav-badge');
        if (navBadge) { if (restants > 0) { navBadge.textContent = restants; } else { navBadge.style.display = 'none'; } }
    }

    conteneur.querySelectorAll('.sges-notif-item[data-notif-id]').forEach(function (item) {
        item.addEventListener('click', function () {
            var lien = item.getAttribute('data-notif-lien');
            if (item.getAttribute('data-notif-statut') === 'non-lue') {
                var url = item.getAttribute('data-notif-url');
                item.setAttribute('data-notif-statut', 'lue');
                item.classList.remove('non-lue');
                var puce = item.querySelector('.puce');
                if (puce) { puce.remove(); }
                if (!lien) { item.style.cursor = 'default'; }
                rafraichirCompteurs();
                if (url) {
                    // keepalive : la requete de marquage aboutit meme si l'on navigue juste apres.
                    fetch(url, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: '_csrf=' + encodeURIComponent(csrf),
                        keepalive: true
                    }).catch(function () { /* silencieux */ });
                }
            }
            // Une notification avec un lien mene vers la page de detail concernee.
            if (lien) { window.location.href = lien; }
        });
    });
});
