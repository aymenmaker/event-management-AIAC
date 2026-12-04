# AIAC Event Management — Backend

Backend REST Spring Boot pour gérer les utilisateurs, les salles, les demandes de réservation, les événements et les participations.

## 1. Principes de conception

Le code est organisé **par fonctionnalité** plutôt que dans de grands dossiers techniques globaux. Chaque module contient son contrôleur, son service, son dépôt, ses entités, ses DTO et son mapper.

```text
ma.aiac.eventmanagement
├── auth
├── user
├── room
├── reservation
├── event
├── participation
└── common
    ├── api
    ├── bootstrap
    ├── config
    ├── exception
    ├── mail
    ├── persistence
    ├── security
    └── util
```

Cette organisation évite les contrôleurs trop longs, les services qui font tout, les conversions répétées et les dépendances circulaires.

## 2. Améliorations principales

- DTO Java `record` pour les entrées et les réponses.
- Les entités JPA ne sont jamais renvoyées directement par les contrôleurs.
- Mappers dédiés et réutilisables.
- Audit `createdAt` centralisé dans une classe JPA commune, sans répétition dans les entités.
- Une seule gestion centralisée des erreurs avec un code d'erreur stable.
- Un principal JWT typé contenant l'identifiant, l'email et le rôle.
- Aucun accès répété à l'utilisateur courant à partir de son email dans chaque service.
- Configuration centralisée avec `@ConfigurationProperties`, sans répétition de `@Value`.
- CORS configurable pour Angular.
- Verrou pessimiste lors de l'approbation d'une réservation afin d'éviter deux approbations concurrentes sur la même salle.
- Contraintes uniques pour empêcher un événement en double ou une participation en double.
- Notifications séparées de la logique métier, envoyées seulement après le commit. Une panne SMTP ne fait pas annuler l'opération métier.
- Schéma versionné avec Flyway ; Hibernate valide la structure au lieu de la modifier silencieusement.
- Suppression logique des utilisateurs et des salles afin de conserver l’historique métier.
- Bootstrap administrateur désactivé par défaut.
- Collection Postman mise à jour avec sauvegarde automatique des tokens et des identifiants.
- Pipeline GitHub Actions qui exécute les tests à chaque push et pull request sur `main`.

## 3. Prérequis

- Java 21 (LTS, also builds on JDK 25)
- MySQL
- Git
- IntelliJ IDEA ou VS Code

La base doit exister :

```sql
CREATE DATABASE event_management_db
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
```

## 4. Configuration PowerShell

Dans le terminal ouvert à la racine du projet, là où se trouve `pom.xml` :

```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-25.0.5.0.2"

$env:DB_URL = "jdbc:mysql://localhost:3306/event_management_db"
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "TON_MOT_DE_PASSE_MYSQL"

$env:JWT_SECRET = "AIAC-super-secret-jwt-key-2026-minimum-32-characters"
$env:JWT_EXPIRATION = "24h"

$env:CORS_ALLOWED_ORIGINS = "http://localhost:4200"
$env:SMTP_ENABLED = "false"

$env:FLYWAY_ENABLED = "true"
$env:JPA_DDL_AUTO = "validate"
```

Les variables restent actives uniquement dans le terminal courant.

## 5. Base de données et migrations

Le schéma est versionné avec Flyway :

```text
src/main/resources/db/migration/V1__create_initial_schema.sql
```

- Sur une base vide, Flyway crée les tables.
- Sur l'ancienne base déjà remplie, `baseline-on-migrate` initialise l'historique Flyway sans supprimer les données.
- Hibernate utilise `validate` et signale une incohérence de schéma au lieu de modifier la base automatiquement.

Fais une sauvegarde de `event_management_db` avant le premier lancement de cette nouvelle version.

## 6. Tester et lancer

```powershell
.\mvnw.cmd clean test
```

Puis :

```powershell
.\mvnw.cmd spring-boot:run
```

Le backend démarre sur :

```text
http://localhost:8080
```

## 7. Administrateur initial

Le mécanisme est désactivé par défaut. Pour créer un premier administrateur :

```powershell
$env:ADMIN_BOOTSTRAP_ENABLED = "true"
$env:ADMIN_BOOTSTRAP_EMAIL = "admin@aiac.ma"
$env:ADMIN_BOOTSTRAP_PASSWORD = "ChangeThisStrongPassword123!"
$env:ADMIN_BOOTSTRAP_FIRST_NAME = "AIAC"
$env:ADMIN_BOOTSTRAP_LAST_NAME = "Administrator"

.\mvnw.cmd spring-boot:run
```

Après sa création, arrêter l'application et désactiver le bootstrap :

```powershell
$env:ADMIN_BOOTSTRAP_ENABLED = "false"
```

Le mécanisme ne remplace jamais un utilisateur existant.

## 8. Authentification

### Inscription membre

```http
POST /api/auth/register
```

```json
{
  "firstName": "Nadia",
  "lastName": "Bennani",
  "email": "nadia@aiac.ma",
  "password": "12345678"
}
```

### Connexion

```http
POST /api/auth/login
```

```json
{
  "email": "nadia@aiac.ma",
  "password": "12345678"
}
```

Réponse :

```json
{
  "user": {
    "id": 4,
    "firstName": "Nadia",
    "lastName": "Bennani",
    "fullName": "Nadia Bennani",
    "email": "nadia@aiac.ma",
    "role": "MEMBER",
    "enabled": true
  },
  "accessToken": "...",
  "tokenType": "Bearer",
  "expiresInSeconds": 86400
}
```

Le frontend doit conserver `accessToken` et envoyer :

```http
Authorization: Bearer LE_TOKEN
```

### Utilisateur courant

```http
GET /api/auth/me
```

## 9. Routes principales

| Méthode | Route | Rôle |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | Connecté |
| GET | `/api/admin/users?page=0&size=10` | ADMIN |
| POST | `/api/admin/users` | ADMIN |
| PUT | `/api/admin/users/{id}` | ADMIN |
| PATCH | `/api/admin/users/{id}/status` | ADMIN |
| GET | `/api/rooms` | MEMBER, ADMIN |
| GET | `/api/rooms/{id}` | MEMBER, ADMIN |
| GET | `/api/rooms/{id}/availability?date=YYYY-MM-DD` | MEMBER, ADMIN |
| POST | `/api/rooms` | ADMIN |
| PUT | `/api/rooms/{id}` | ADMIN |
| DELETE | `/api/rooms/{id}` | ADMIN |
| POST | `/api/reservations` | MEMBER |
| GET | `/api/reservations/my` | MEMBER |
| GET | `/api/reservations` | ADMIN |
| GET | `/api/reservations/{id}` | ADMIN |
| PUT | `/api/reservations/{id}/decision` | ADMIN |
| GET | `/api/events` | MEMBER, ADMIN |
| GET | `/api/events/{id}` | MEMBER, ADMIN |
| PUT | `/api/events/{id}/cancel` | Organisateur, ADMIN |
| POST | `/api/participations/events/{eventId}` | MEMBER |
| GET | `/api/participations/my` | MEMBER |
| GET | `/api/participations` | ADMIN |

## 10. Règles métier

- La suppression d’un utilisateur désactive son compte sans effacer son historique.
- La suppression d’une salle la désactive sans effacer les réservations existantes.
- Une salle inactive ne peut pas être réservée.
- L'heure de fin doit être postérieure à l'heure de début.
- Le début d'une réservation doit être dans le futur.
- Une demande est créée avec le statut `PENDING`.
- Seul un administrateur peut choisir `APPROVED` ou `REJECTED`.
- L'approbation crée automatiquement un événement `CONFIRMED`.
- Deux créneaux adjacents sont autorisés ; deux créneaux qui se chevauchent sont refusés.
- Un membre ne peut participer qu'une fois au même événement.
- L'organisateur peut annuler au moins 24 heures avant le début.
- Un administrateur peut annuler même dans les 24 dernières heures.
- L'annulation passe l'événement et sa réservation à `CANCELLED`, puis libère le créneau.

## 11. Format des erreurs

```json
{
  "timestamp": "2026-07-29T11:00:00",
  "status": 409,
  "error": "Conflict",
  "code": "RESERVATION_CONFLICT",
  "message": "La salle est déjà réservée sur ce créneau",
  "path": "/api/reservations/5/decision",
  "fieldErrors": {}
}
```

Codes HTTP principaux :

- `200` consultation ou modification réussie
- `201` création réussie
- `204` désactivation réussie
- `400` données invalides
- `401` token absent, invalide ou expiré
- `403` rôle insuffisant
- `404` ressource introuvable
- `409` conflit ou doublon

## 12. Postman

Importer :

```text
postman/AIAC-Backend.postman_collection.json
postman/AIAC-Backend.postman_environment.json
```

Sélectionner l'environnement `AIAC Backend - Local`. Les identifiants administrateur de l'environnement correspondent au bootstrap montré dans ce README ; adapte-les si tu conserves ton ancien compte `youssef@aiac.ma`.

Ordre conseillé :

1. Register member
2. Login member
3. Login admin
4. Create room
5. Create reservation
6. Approve reservation
7. Confirmed events
8. Participate
9. My participations
10. Cancel event
11. Room availability

Les scripts Postman enregistrent automatiquement :

- `memberToken`
- `adminToken`
- `roomId`
- `reservationId`
- `eventId`

## 13. EMAIL CONFIGURATION

La configuration email appartient uniquement au backend. Aucune variable ni aucun secret SMTP ne doit être placé dans l'application Angular.

### Mode simulation

Ce mode est activé par défaut et ne nécessite aucun compte SMTP :

```powershell
$env:SMTP_ENABLED = "false"
$env:ADMIN_EMAIL = "admin@aiac.ma"
```

Les emails ne quittent pas l'application. Leur destinataire, leur sujet et leur contenu sont affichés dans les logs sous l'en-tête `[MAIL SIMULATION]`. `MAIL_USERNAME` et `MAIL_PASSWORD` peuvent rester absents.

### Mode SMTP

```powershell
$env:SMTP_ENABLED = "true"
$env:MAIL_HOST = "smtp.gmail.com"
$env:MAIL_PORT = "587"
$env:MAIL_USERNAME = "adresse@gmail.com"
$env:MAIL_PASSWORD = "APP_PASSWORD"
$env:MAIL_FROM = "adresse@gmail.com"
$env:ADMIN_EMAIL = "adresse_admin@gmail.com"
$env:MAIL_TEST_RECIPIENT = "boite_demo@gmail.com"
```

Variables disponibles :

| Variable | Valeur par défaut | Description |
|---|---|---|
| `SMTP_ENABLED` | `false` | Active l'envoi SMTP réel |
| `MAIL_HOST` | `smtp.gmail.com` | Serveur SMTP |
| `MAIL_PORT` | `587` | Port SMTP |
| `MAIL_USERNAME` | vide | Identifiant SMTP |
| `MAIL_PASSWORD` | vide | Secret SMTP |
| `MAIL_FROM` | `no-reply@aiac.ma` | Adresse expéditrice |
| `ADMIN_EMAIL` | vide | Destinataire des nouvelles demandes |
| `MAIL_TEST_RECIPIENT` | vide | Redirige tous les emails SMTP vers une boîte de démonstration |

Avec Gmail, utiliser un **App Password** après activation de la vérification en deux étapes. Ne jamais utiliser ni versionner le mot de passe normal du compte. Quand `MAIL_TEST_RECIPIENT` est défini, le destinataire métier reste utilisé pour construire le message, mais l'envoi SMTP est centralement redirigé vers cette adresse. Laisser cette variable vide en production.

Les messages sont encodés en UTF-8 et les connexions SMTP utilisent STARTTLS avec des délais maximum de cinq secondes. Les notifications sont envoyées uniquement après le commit de la transaction métier. Une panne SMTP est journalisée sans secret et ne remet pas en cause la réservation ou l'annulation déjà validée.

## 13 bis. Exploitation et documentation de l’API

| Point d’accès | Rôle |
|---|---|
| `GET /swagger-ui.html` | Documentation interactive (désactivable avec `API_DOCS_ENABLED=false`) |
| `GET /v3/api-docs` | Schéma OpenAPI 3 |
| `GET /actuator/health` (`/liveness`, `/readiness`) | Sondes de santé publiques |
| `GET /actuator/info` | Version de l’application |

Chaque requête reçoit un identifiant de corrélation `X-Request-Id` (réutilisé s’il est fourni par le client), ajouté aux logs et renvoyé dans la réponse.

L’image Docker (`Dockerfile`) est construite en deux étapes, s’exécute avec un utilisateur non-root et découpe le JAR en couches pour optimiser le cache.

## 14. Tests automatisés

La suite inclut des tests sur :

- le chargement du contexte ;
- les autorisations `401` et `403` ;
- les règles de temps des réservations ;
- la détection des chevauchements et l'autorisation des créneaux adjacents ;
- le blocage des participations en double ;
- la règle d'annulation à 24 heures ;
- la désactivation logique des utilisateurs et des salles.

Commande :

```powershell
.\mvnw.cmd clean test
```

## 15. Git

Les secrets ne doivent pas être ajoutés au dépôt. Le fichier `.env` est ignoré. Le fichier `.env.example` contient seulement des exemples.

```powershell
git add .
git commit -m "Refactor backend architecture"
git push
```
