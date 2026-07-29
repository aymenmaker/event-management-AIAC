# Architecture du backend

## Découpage vertical

Chaque fonctionnalité possède son propre périmètre :

```text
auth/            inscription, connexion, utilisateur courant
user/            administration des comptes
room/            salles et disponibilités
reservation/     demandes, validation et conflits
event/           événements confirmés et annulation
participation/   inscriptions des membres
common/          sécurité, erreurs, configuration, email et utilitaires
```

## Responsabilités

### Controller

- Reçoit la requête HTTP.
- Lance la validation Jakarta.
- Récupère le principal authentifié.
- Délègue au service.
- Ne contient aucune règle métier.

### Service

- Porte les cas d'utilisation et les transactions.
- Applique les règles métier.
- Orchestre les dépôts et les autres services.
- Retourne uniquement des DTO de réponse.

### Repository

- Contient uniquement l'accès aux données.
- Utilise `@EntityGraph` pour charger les relations nécessaires sans N+1.
- Utilise un verrou pessimiste lors des décisions concurrentes.

### Entity

- Représente l'état persistant.
- Expose des méthodes métier telles que `approve`, `reject`, `cancel` et `update`.
- N'est jamais exposée directement par l'API.

### Mapper

- Centralise la conversion Entity → Response.
- Évite de répéter les mêmes constructions dans plusieurs services.

### DTO

- Les requêtes et réponses sont des `record` immuables.
- Les validations HTTP restent à la frontière de l'application.

## Sécurité

Le JWT est traité dans un filtre unique. Après validation, `AppUserPrincipal` fournit :

- l'identifiant utilisateur ;
- l'email ;
- le rôle ;
- le statut du compte.

Les services reçoivent l'identifiant du principal au lieu de rechercher l'utilisateur courant par email dans chaque fonctionnalité.

## Gestion des erreurs

Toutes les erreurs métier passent par :

```text
BusinessException + ErrorCode + GlobalExceptionHandler
```

Il n'existe pas une classe d'exception différente pour chaque petit cas. Le format JSON est cohérent pour toute l'API.

## Concurrence des réservations

Lorsqu'un administrateur approuve une demande :

1. la demande est verrouillée ;
2. la ligne de la salle est verrouillée ;
3. le backend revérifie les conflits ;
4. la demande passe à `APPROVED` ;
5. l'événement est créé dans la même transaction.

Deux administrateurs ne peuvent donc pas approuver simultanément deux créneaux incompatibles pour la même salle.

## Notifications après validation de la transaction

Les messages email sont construits pendant le cas d'utilisation, mais ils ne sont envoyés qu'après le `commit` de la transaction. Ainsi, aucun email d'approbation ou d'annulation n'est envoyé si la transaction métier est finalement annulée. Une panne SMTP est journalisée sans annuler l'opération métier.

## Migrations et compatibilité de la base

Les noms de tables et de colonnes principales restent compatibles :

- `users`
- `rooms`
- `reservation_requests`
- `events`
- `participations`

Flyway possède le schéma initial dans :

```text
src/main/resources/db/migration/V1__create_initial_schema.sql
```

Hibernate utilise `validate` par défaut et ne modifie plus silencieusement la structure de la base. `baseline-on-migrate` permet de raccorder une base existante au suivi Flyway sans supprimer ses données. Une sauvegarde reste obligatoire avant la première exécution sur une base existante.

## Conservation de l’historique

Les routes `DELETE` des utilisateurs et des salles réalisent une suppression logique : le compte est désactivé ou la salle devient inactive. Les réservations, événements et participations restent ainsi auditables et aucune clé étrangère historique n’est cassée.
