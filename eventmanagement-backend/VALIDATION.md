# Validation du livrable

Contrôles effectués avant la création de l'archive :

- cohérence des packages et des chemins Java ;
- compilation structurelle des 71 fichiers Java principaux ;
- compilation structurelle des 7 fichiers de tests ;
- validation syntaxique de `pom.xml` ;
- validation syntaxique des fichiers JSON, YAML et SQL présents dans le projet ;
- absence de secrets réels, de `target`, `.idea`, `.git` et `.m2` dans l'archive ;
- vérification des routes, DTO, mappers, règles métier et contraintes de base de données.

La compilation structurelle utilise des interfaces externes simulées afin de détecter les erreurs Java internes. Elle ne remplace pas un vrai build Maven avec Spring Boot, Hibernate et MySQL.

Validation finale à exécuter sur le poste de développement :

```powershell
.\mvnw.cmd clean test
```

Puis :

```powershell
.\mvnw.cmd spring-boot:run
```
