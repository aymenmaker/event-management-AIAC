# Guide de migration depuis l'ancien backend

## 1. Ne pas écraser immédiatement l'ancien projet

Extraire cette version dans un nouveau dossier, par exemple :

```text
C:\Users\aymen\OneDrive\Desktop\aiac\eventmanagement-backend-senior
```

Conserver l'ancien dossier jusqu'à l'obtention de `BUILD SUCCESS` et la validation du parcours Postman.

## 2. Sauvegarder la base MySQL

Avant le premier démarrage avec Flyway, exporter `event_management_db` depuis MySQL Workbench.

Les tables conservées sont :

```text
users
rooms
reservation_requests
events
participations
```

Flyway est configuré avec `baseline-on-migrate` afin de rattacher une base existante à l'historique des migrations sans effacer les données.

## 3. Changement de la réponse d'authentification

L'ancien champ JWT `token` devient :

```json
{
  "accessToken": "..."
}
```

La collection Postman fournie est déjà adaptée. Le futur frontend Angular devra lire `accessToken`.

## 4. Routes conservées

Les routes métier existantes restent sous les mêmes chemins :

```text
/api/auth
/api/admin/users
/api/rooms
/api/reservations
/api/events
/api/participations
```

Une route a été ajoutée :

```http
GET /api/auth/me
```

## 5. Vérification obligatoire

Dans PowerShell :

```powershell
.\mvnw.cmd clean test
.\mvnw.cmd spring-boot:run
```

Puis importer les deux fichiers du dossier `postman` et exécuter le parcours complet décrit dans `README.md`.

## 6. Remplacement du dépôt Git

Après validation seulement :

```powershell
git status
git add .
git commit -m "Refactor backend with feature-based architecture"
git push
```
