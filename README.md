# AIAC Events

Plateforme de gestion des événements et des réservations de salles de l’**Académie Internationale Mohammed VI de l’Aviation Civile**.

Les membres demandent une salle pour un événement, l’administration attribue une salle compatible, l’événement devient public et les membres s’y inscrivent.

| | |
|---|---|
| **Frontend** | Angular 21 (standalone, signals, OnPush), SCSS design system, thème clair/sombre |
| **Backend** | Spring Boot 4.1, Java 21 (LTS, also builds on JDK 25), Spring Security + JWT, JPA/Hibernate, Flyway |
| **Base de données** | MySQL 8 (H2 en mémoire pour les tests) |
| **Qualité** | 126 tests backend, 58 tests frontend, CI GitHub Actions |
| **Exploitation** | Docker multi-stage, Actuator (health probes), OpenAPI/Swagger, corrélation des requêtes |

## Démarrage rapide (Docker)

```bash
cp .env.example .env        # puis remplacer les secrets
docker compose up --build
```

- Application : <http://localhost:4200>
- API : <http://localhost:8080/api>
- Documentation interactive de l’API : <http://localhost:8080/swagger-ui.html> (avec `API_DOCS_ENABLED=true` dans `.env`)
- Santé : <http://localhost:8080/actuator/health>

L’administrateur initial est créé à partir de `ADMIN_BOOTSTRAP_*` dans `.env` (désactivez-le ensuite).

## Développement local

**Backend** (MySQL requis, voir [`eventmanagement-backend/README.md`](eventmanagement-backend/README.md)) :

```bash
cd eventmanagement-backend
cp .env.example .env
./mvnw spring-boot:run
```

**Frontend** :

```bash
cd eventmanagement-frontend
npm ci
npm start                   # http://localhost:4200
```

## Structure

```text
.
├── eventmanagement-backend/    API REST Spring Boot (découpage vertical par fonctionnalité)
├── eventmanagement-frontend/   SPA Angular (core / features / shared)
├── docker-compose.yml          MySQL + API + frontend nginx
└── .github/workflows/ci.yml    Tests et build des deux applications
```

## Points techniques

### Backend
- **Architecture verticale** : `auth`, `room`, `reservation`, `event`, `participation`, `admin` ; contrôleurs sans logique métier, services transactionnels, DTO `record` immuables, mappers dédiés.
- **Sécurité** : JWT sans état, BCrypt (coût 12), autorisations par rôle et par route, réponses 401/403 JSON homogènes.
- **Robustesse** : verrou pessimiste lors des décisions de réservation, détection des conflits de créneaux, migrations Flyway versionnées, gestion centralisée des erreurs.
- **Observabilité** : identifiant `X-Request-Id` propagé dans les logs (MDC) et renvoyé au client, sondes `liveness` / `readiness`, arrêt gracieux, compression HTTP.
- **Documentation** : schéma OpenAPI généré automatiquement avec authentification Bearer.

### Frontend
- **Design system** : jetons de design (couleurs, ombres, rayons, mouvements) en variables CSS, thème clair/sombre persistant qui respecte la préférence système.
- **Animations** : entrée des pages, grilles en cascade, compteurs animés, squelettes de chargement, toasts avec barre de progression, dialogues animés — désactivées si `prefers-reduced-motion`.
- **Architecture** : composants standalone, signals, `OnPush`, chargement paresseux des routes, intercepteur JWT, garde de rôles.
- **Accessibilité** : navigation clavier, rôles ARIA, focus visibles, contrastes vérifiés dans les deux thèmes.
