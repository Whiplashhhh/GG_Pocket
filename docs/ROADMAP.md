# Roadmap

Découpage du §18 de la spec en tâches à cocher. Une phase ne commence que lorsque la précédente est verte et documentée.
Un « TODO » dans le code n'existe pas : il devient une ligne ici.

Légende : `[x]` fait · `[ ]` à faire · `[~]` commencé.

## Phase 0 — Fondations

- [x] Docs de pilotage : ROADMAP, PROGRESS, DECISIONS (choix du §19 recopiés, versions épinglées)
- [x] DESIGN.md (palette, typographie, mise en page, wireframes, étiquette de voie, relecture « générique ? »)
- [x] README (démarrage local en 5 minutes), CONTRIBUTING, ARCHITECTURE (domaines, couches, flux, modèle cible en mermaid)
- [x] `VERSION`, `CHANGELOG.md` (Keep a Changelog, section « Non publié »), `.gitignore`, `.gitattributes`, `.editorconfig`, `.env.example`
- [x] Backend : projet Maven + wrapper, Spring Boot 4.1, découpage par domaine (`platform` d'abord)
- [x] Backend : `/api/v1/meta` (version, environnement, commit, branche)
- [x] Backend : Problem Details avec `code` métier (validation, 404, 405, 401, 403, 500)
- [x] Backend : Spring Security « tout fermé sauf liste blanche »
- [x] Backend : Flyway + migration V1 (`instance_marker`) + garde-fou d'environnement au démarrage
- [x] Backend : horloge injectable (`Clock`) ; la zone `Europe/Paris` arrive avec la première règle calendaire (phase 1)
- [x] Backend : tests unitaires, tests d'intégration Testcontainers, ArchUnit (couches et entités non exposées)
- [x] Backend : contrat OpenAPI exporté et comparé au fichier commité
- [x] Frontend : Vite + Vue 3 + TS strict, ESLint/Prettier, Vitest, Playwright (iPhone 13 + Desktop Chrome)
- [x] Frontend : vue-i18n (`fr.json` structuré par écran), Vue Router, Pinia, TanStack Query
- [x] Frontend : client API typé généré depuis l'OpenAPI (`pnpm api:types`) + vérification de synchro
- [x] Frontend : tokens, thèmes clair/sombre/auto, polices auto-hébergées
- [x] Frontend : composants de base (bouton, bouton icône, avatar, badge de rôle, état vide, contrôle segmenté, squelette, grille d'inserts)
- [x] Frontend : étiquette de voie + prise dessinée
- [x] Frontend : app shell (header, 5 onglets, FAB « Nouvelle séance », bandeau DEV, pied de version) et écrans vides drôles
- [x] Frontend : galerie des composants `/dev/galerie` (dev uniquement)
- [x] `deploy/compose.local.yml` (PostgreSQL)
- [x] `.github/workflows/ci.yml` : backend, frontend, synchro des types, e2e, gitleaks
- [x] Captures clair/sombre 360 px et 1280 px, relues et critiquées
- [x] Revue critique de fin de phase (sécurité + UX), corrections
- [x] CI verte (backend : 20 tests unitaires + 10 d'intégration ; frontend : 49 Vitest + e2e iPhone 13 et Desktop Chrome)
- [x] PR « Phase 0 — Fondations » fusionnée

## Phase 1 — Comptes et rôles

- [x] Modèle `User`, rôles hiérarchiques, statut ; migrations
- [x] Codes d'inscription (CRUD admin, expiration, plafond d'utilisations, compteur) + limitation de débit sur la saisie du code
- [x] Inscription (formulaire une page, mots de passe courants refusés, accord parental < 15 ans, consentement « Tes données »)
- [x] Connexion / déconnexion, Spring Session JDBC, cookie HttpOnly Secure SameSite=Lax, 180 jours glissants, « Rester connecté »
- [x] CSRF adapté SPA : côté serveur déjà en place (`csrf.spa()`) ; côté front, middleware openapi-fetch qui recopie le cookie `XSRF-TOKEN` dans `X-XSRF-TOKEN` sur les requêtes non-GET
- [x] Limitation de débit connexion / inscription / réinitialisation ; messages qui ne révèlent pas l'existence d'un pseudo
- [x] Mes appareils (liste des sessions, fermer une ou toutes les autres)
- [x] Onboarding (photo, infos passables) ; upload d'avatar sécurisé (type réel, taille, ré-encodage, EXIF supprimé)
- [x] PWA : manifeste, service worker (stratégie `prompt`), page hors ligne
- [x] Invitation à installer (Android natif, tutoriel iOS, navigateurs intégrés, déjà installée, « Plus tard » 7 jours × 3)
- [x] Profil de base + réglages (thème, mot de passe, classements)
- [x] Gestion des membres (tableau, fiche, rôles selon matrice §5, désactivation, dernier admin protégé, pas de modification de son propre rôle)
- [x] Lien de réinitialisation 24 h usage unique (haché), fermeture des autres sessions
- [x] Journal d'audit (écriture + lecture direction/admin)
- [x] Code admin de premier démarrage (usage unique, 24 h, affiché une fois dans les logs)
- [x] Page « Tes données » (contenu de base)
- [x] Seed des comptes (profil `dev`, `GG_ALLOW_DEMO_SEED`, refus si marqueur `prod` ou comptes non seedés)
- [x] Tests d'autorisation pour chaque rôle sur chaque endpoint ; e2e inscription → installation → retour 30 jours plus tard (horloge simulée)
- [x] Revues sécurité et UX de fin de phase, corrections
- [x] PR « Phase 1 — Comptes et rôles » relue et fusionnée par Willem
- [x] Contrôle sur un vrai iPhone de la copie des cookies à l'installation (D-041) : session gardée (iOS 27, 2026-10-21)

## Phase 2 — Environnements et pipeline

- [x] Limiteur de débit : plafond dur du nombre de clés suivies (revue sécurité phase 1, L3)
- [x] Dockerfiles backend et frontend (multi-étapes, non root, version et commit injectés)
- [x] `compose.yml`, `compose.dev.yml`, `compose.prod.yml`, Caddy (TLS, en-têtes de sécurité, CSP stricte, `/api` proxifié)
- [x] Limites mémoire, `MaxRAMPercentage`, healthchecks, `restart: unless-stopped`
- [x] Dev déployé : aucun repli sur les identifiants locaux `ggpocket` (variables `GG_DB_*` obligatoires hors machine locale)
- [x] Port 8080 de l'API jamais publié ; Caddy ne relaie pas un `X-Forwarded-For` venu du client (`server.forward-headers-strategy: native` fait confiance aux réseaux privés)
- [x] `deploy-dev.yml` (manuel ou label `deploy:dev`, option reset + seed)
- [x] `prepare-release.yml`, `release.yml` (tag, branche `prod/X.Y.Z`, GitHub Release, images ghcr, déploiement approuvé)
- [x] Scripts `backup.sh`, `restore.sh` (testé), `deploy.sh`, `rollback.sh` ; rétention 14 j + 8 semaines
- [x] CI : build des images, scan Trivy, e2e contre la stack Docker
- [x] Dependabot ou Renovate
- [x] DEPLOYMENT.md
- [x] Demander à Willem les infos du §20 (serveur, domaines, DNS, accès dev)
- [x] Willem : `.github/scripts/setup-github.sh --host <ip>` puis `bootstrap.sh` sur le VPS (DEPLOYMENT.md §2-3)
- [x] Premier déploiement dev, release de test `0.1.0`, rollback testé (0.1.1 → 0.1.0 → 0.1.1, le 2026-10-21)
- [x] Protection de branche `main` (PR + CI obligatoires) : règle en place, « Deploy config » et « Docker stack » ajoutés par `setup-github.sh`

## Phase 3 — Topo

- [x] Voie préférée dans l'onboarding et le profil (D-055)
- [x] Configuration du club : secteurs, cordes, couleurs de prises, cotations (seed de configuration identique dev/prod)
- [x] Gestion des voies (créer, modifier, dupliquer, photo, styles, conseil d'ouvreur)
- [x] Liste du topo : tris, filtres combinables, regroupement par secteur
- [x] Fiche voie (statistiques d'ascensions et « mon historique » en phase 4, D-080)
- [x] Commentaires (ajout, suppression des siens, modération)
- [x] Coups de cœur (limite de 2, « Ton cœur est plein »)
- [x] « Je sais la faire » manuel (mouli / tête)
- [x] Démontage, remontage, archives ; avertissement si coups de cœur
- [x] Dernière chance + pop-up « J'accepte leurs destins »
- [x] Captures 360 / 1280 px, clair et sombre, regardées et corrigées (revue UX, D-083)

## Phase 4 — Séances

Découpée en trois PR successives (décidé avec Willem le 2026-10-23), chacune fusionnée et testable sur le dev avant la
suivante. Branches : `feature/seances-<version>`, `feature/planning-<version>`, `feature/comptes-<version>`, chacune
créée depuis `main` à jour.

### PR 4.1 — Séances (`feature/seances-0.2.0`)

- [x] Nouvelle séance (sélecteur rapide, lignes d'ascension, duplication, réordonner)
- [x] Brouillon IndexedDB + file d'attente hors ligne (photo comprise)
- [x] Photo de séance (compression client, traitement serveur)
- [x] Modification / suppression (mois non figé)
- [x] « Je sais la faire » automatique (source `ASCENT`)
- [x] Fiche voie : statistiques d'ascensions et « mon historique » ; tri du topo par réalisations (D-080)

### PR 4.2 — Planning, À faire, Carnet (`feature/planning-0.3.0`)

- [x] Planning (calendrier lundi en premier, bilan du mois, série en cours)
- [x] À faire (mouli / tête, progression, annulation)
- [x] Carnet personnel
- [x] Lecture hors ligne du topo, du profil, du planning et de l'À faire (D-095)

### PR 4.3 — Comptes et données personnelles

- [x] Export JSON de mes données, suppression de compte (libre-service et admin) avec anonymisation « Ancien·ne membre » (D-055)
- [x] Suppression de compte : supprimer soi-même le fichier et la ligne de l'avatar (`media_file.owner_id` passe à null) ;
      créditer « Ancien·ne membre » sur les voies ouvertes (`route_setter` est en `on delete cascade`)
- [x] Colonne « séances » du tableau des membres (D-055)

## Phase 5 — Social

Découpée en deux PR (D-098), chacune fusionnée et testable sur le dev avant la suivante.

### PR 5.1 — Amis (`feature/amis-0.5.1`)

- [x] Annuaire (recherche, demandes d'amis, filtre « Mes amis »)
- [x] Amitiés (demande, acceptation, refus, annulation, retrait, pastille ; demandes dans le profil, D-099)
- [x] Profil public d'un membre ; séances, photos et carnet d'un ami (visibilité « amis » seulement)
- [x] Seed des amitiés, export des amitiés

### PR 5.2 — Fil d'actu (`feature/fil-0.6.0`)

- [x] Fil d'actu (mes séances et celles de mes amis, pagination par curseur, carte avec l'auteur)
- [x] Réactions (4, une par personne)
- [x] Commentaires de séance + modération (Gestion > Modération, journal d'audit)
- [x] Seed des réactions et commentaires, export, suppression de compte (D-100)

### PR 5.3 — L'assureur (`feature/assureur-0.7.0`, demande de Willem, D-101)

- [x] Un assureur par voie (membre du club, amis en tête), affiché sur la séance
- [x] Profil > Mes assurages : retirer son nom
- [x] Seed, export, suppression de compte

## Phase 6 — Podium et statistiques

### PR 6.1 — Le podium (`feature/podium-0.8.0`, D-103)

- [x] Classements en direct (séances, voies), ex-aequo
- [x] Tâche de clôture mensuelle (le 8 à 04:00, idempotente) + verrouillage des séances du mois figé
- [x] Historique des mois
- [x] Suppression de compte (« Ancien·ne membre »), export, seed par la vraie tâche

### PR 6.2 — Statistiques de gestion (`feature/stats-0.8.0`, D-104)

- [x] Fréquentation d'un mois par voie (ascensions, topées, enchaînées, grimpeurs, réussite), tri, export CSV
- [x] Bilan du topo (cotations, secteurs, grille des cordes, plus/moins grimpées, ancienneté, coups de cœur)

## Phase 7 — Badges

- [x] Moteur pur et recalculable, catalogue complet, un test par badge (PR 7.1, D-105)
- [x] Icônes de badges dessinées (PR 7.2)
- [x] Bibliothèque de badges, badges dans le fil, ancienneté (bibliothèque, favoris et ancienneté : PR 7.2, D-106 ; fil : PR 7.3)
- [x] Moment de déblocage (PR 7.3)

## Phase 8 — Finitions et lancement

- [x] Comptes « Touriste » et validation des nouveaux comptes par la direction (D-107, `feature/comptes-touristes-0.9.0`)
- [ ] Logo téléversable (clair/sombre) et ses emplacements ; icônes PWA ; captures d'écran du manifeste (D-055)
- [x] « Quoi de neuf ? » (CHANGELOG embarqué, fenêtre une fois par version) — D-108
- [x] Audits accessibilité et Lighthouse ≥ 90 (D-114 ; axe et Lighthouse gardés dans la CI)
- [x] Revue de sécurité complète (D-112 ; trois points à trancher par Willem)
- [ ] Seed final, démarrage d'une prod vide vérifié
- [x] `docs/GUIDE_CLUB.md` (à compléter avec le logo quand il sera téléversable)
- [x] Déploiement de la prod sur le serveur du club, derrière son proxy partagé (D-126, DEPLOYMENT.md §10)
- [ ] Mise en place sur le serveur du club par Willem (scripts `setup-prod-shared.sh` puis `setup-shared.sh`)
- [x] Release `1.0.0` (déclenchée par Willem, 2026-11-08)

## Version 1.1.0

- [x] Séance : toutes les voies du mur dans une liste dépliable sous la recherche (D-127, `feature/credit-et-liste-voies-1.0.0`)
- [x] Profil : « Développé par Willem Vanbaelinghem » en pied de page, sans annonce (D-127)

## Version 1.2.0 — retours du club du 2026-11-16 (D-128)

- [x] Badge « Première cotation » gagné à l'enchaînement, en tête comme en mouli (`feature/badge-enchainement-heure-1.1.0`)
- [x] Heure de publication sur les cartes de séance
- [x] Qui a réagi : toucher les réactions d'une séance montre qui a mis quoi (`feature/qui-a-reagi-1.1.0`)
- [x] Répondre à un commentaire de séance, réponses en retrait sous le premier commentaire (`feature/repondre-commentaires-1.1.0`)
- [x] Cloche : réactions et commentaires sur mes séances, réponses, séances d'amis, demandes d'ami, point rouge (`feature/cloche-1.1.0`)
- [x] Notifications push (PWA installée) : abonnement par appareil, réglage par type (D-130, `feature/notifications-push-1.1.0`)
- [ ] Clés VAPID et `GG_PUSH_SUBJECT` dans les `.env` dev et prod (Willem), essai iPhone + Android en dev

## Version 1.3.0 — ambiances de saison (D-132)

- [x] Ambiance de Noël réglable par la direction : neige, bonnets, guirlande, mot du club, séance en fête, dates,
  essai sur son appareil, coupure par chaque membre (`feature/themes-evenementiels-1.2.0`)
- [ ] Essai en dev par la direction, puis release
- [ ] Autres ambiances (Halloween, Pâques, compétition…) si le club en veut (D-132, à valider)

## Version suivante — podium en mètres (D-134)

- [x] Hauteur par corde, classement « Mètres », bascule voies / mètres par la direction (`feature/podium-metres-1.3.0`)
- [ ] Hauteurs des cordes données par Willem, essai en dev, puis release

## Phase 9 — Après lancement (pas sans feu vert)

- [ ] Passkeys, notifications push, graphiques de progression, classement pondéré, e-mail optionnel

## Maintenance (hors phases)

- [x] Retours du club du 2026-11-03 : niveaux des badges, cotations une à une, fil encadré, voie au hasard (D-111)
- [x] Passer à Node 26 LTS après le 2026-10-28 (D-020, fait le 2026-11-01)
- [ ] Passer à TypeScript 7 quand typescript-eslint et openapi-typescript le supportent (D-020)
- [x] Obtenir du club un logo haute définition et sa version fond noir (D-123 ; un vrai vectoriel reste à demander)
- [x] Faire valider par le club les choix « à valider » et récupérer le logo : questionnaire généré depuis
  `docs/QUESTIONNAIRE_CLUB_PROMPT.md`, réponses reçues le 2026-11-07 (D-115 à D-123)
- [ ] Appliquer les réponses du club avant la 1.0 (branche `feature/decisions-club-0.9.0`) :
  - [x] Décisions validées ou remplacées dans `DECISIONS.md`
  - [x] Cotations : « + » dès 5b, « - » dès 6b, 25 cotations, conversion des données (D-115)
  - [x] Badges : « Mois complet » sur les séances libres moins les jours de fermeture, 5 voies, 2 favoris (D-116)
  - [x] Gestion : jours de fermeture de la salle (D-116)
  - [x] Statistiques : taux de réussite sans chute, une barre par cotation (D-117)
  - [x] Assureur·se pour toute la séance, voie par voie sur demande (D-118)
  - [x] Données personnelles : contact, comptes inactifs 1 an / 2 ans, date de naissance obligatoire, mention
    « mineur » pour la direction, âge affichable par les majeur·es seulement (D-119)
  - [x] Fil « tout le club » à double sens (D-120)
  - [x] Voie « à plus de 50 % » : 0,5 au classement Voies (D-121)
  - [x] Pastille bicolore, miniature ronde, série en flammes (D-122)
  - [x] Logo du club et icônes PWA (D-123)
  - [x] Onglet « Juste moi » dans Actu (D-120) ; formulaire de séance en cartes, 2 voies récentes proposées (D-124)
  - [x] « Dico » des badges : titres d'ancienneté et couleurs des badges à répétition (D-125, Q14)
- [ ] Idée du club pour après la 1.0 (questionnaire, partie I, « peut-être dans la prochaine version ») : récap mensuel
  à l'ouverture du mois et section « Récaps » dans le profil
