# AIAC Events — Frontend

SPA Angular 21 de la plateforme AIAC Events.

## Commandes

```bash
npm ci                                   # installer les dépendances
npm start                                # serveur de développement (http://localhost:4200)
npx ng test --watch=false                # tests unitaires (Vitest)
npx ng build                             # build de production (dist/)
npx prettier --check "src/**/*.{ts,scss,html}"
```

En développement, l’API est attendue sur `http://localhost:8080/api` (`src/environments/environment.development.ts`).
En production, elle est servie sur la même origine via `/api` (voir `nginx.conf`).

## Organisation

```text
src/
├── styles/                 design system global
│   ├── _tokens.scss        couleurs, ombres, rayons, mouvements (thèmes clair et sombre)
│   ├── _base.scss          reset et typographie
│   ├── _components.scss    boutons, formulaires, tableaux, cartes
│   └── _animations.scss    keyframes et animations globales (respecte prefers-reduced-motion)
└── app/
    ├── core/               authentification, intercepteur, gardes, services API, thème, layout
    ├── features/           pages (auth, member, admin, reservations, errors)
    └── shared/             composants et directives réutilisables
```

## Conventions

- Composants **standalone**, état local en **signals**, détection `OnPush`.
- Couleurs uniquement via les jetons (`var(--aiac-surface)`, `var(--tone-success-fg)`…) pour que le thème sombre fonctionne partout.
- Les animations d’entrée des grilles (`.events-grid`, `.kpi-grid`, `.stagger`…) sont appliquées globalement par `_animations.scss`.
- Le formatage est assuré par Prettier (vérifié en CI).
