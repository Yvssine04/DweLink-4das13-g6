# Backend DweLink

Sept microservices Spring Boot, une Gateway et un serveur Eureka. Présentation générale, équipe et architecture : [README principal](../README.md).

## Modules

| Module | Port | Nom Eureka | Base de données | Spring Boot | Dans docker-compose |
|---|---|---|---|---|---|
| `eureka-server` | 8761 | – | – | 3.2.5 | oui |
| `Gateway` | 5000 | `Gateway` | – | 4.2.0 | oui |
| `user-service` | 8081 | `USER-SERVICE` | PostgreSQL `utilisateur_db` | 3.2.5 | oui |
| `pharmacy-service` | 8082 | `pharmacy-service` | PostgreSQL `pharmacie_db` | 4.1.2 | oui |
| `catalog-service` | 8083 | `catalog-service` | PostgreSQL `catalogue_db` | 4.1.2 | non |
| `inventory-service` | 8084 | `inventory-service` | MongoDB `stock_db` | 4.1.3 | non |
| `reservation-service` | 8085 | `reservation-service` | MySQL `reservation_db` | 3.2.5 | non |
| `donation-service` | 8086 | `donation-service` | PostgreSQL `don_db` | 3.2.5 | non |
| `notification-service` | 8087 | `notification-service` | MongoDB `notification_db` | 4.1.2 | oui |

Tous les modules sont en Java 17.

## Routes de la Gateway

| Chemin | Microservice |
|---|---|
| `/api/auth/**`, `/api/utilisateurs/**`, `/api/demandes-pharmacien/**` | `user-service` |
| `/api/pharmacies/**` | `pharmacy-service` |
| `/api/medicaments/**`, `/api/principes-actifs/**` | `catalog-service` |
| `/api/articles-stock/**`, `/api/lots/**`, `/api/stock/**`, `/api/disponibilite/**` | `inventory-service` |
| `/api/reservations/**` | `reservation-service` |
| `/api/dons/**`, `/api/controles-dons/**`, `/api/remises-solidaires/**` | `donation-service` |
| `/api/notifications/**` | `notification-service` |

La liste des endpoints, avec la page qui les utilise, est dans le [README du frontend](../Frontend/dwelink-frontend/README.md#endpoints-et-pages). Swagger regroupe leur documentation : http://localhost:5000/swagger-ui.html.

## Lancer avec Docker

### Conteneurs

| Conteneur | Port sur le PC | Port dans Docker |
|---|---|---|
| PostgreSQL 16 | 5433 | 5432 |
| MongoDB 8 | 27018 | 27017 |
| RabbitMQ 4 | 5673, console 15673 | 5672, 15672 |
| Keycloak 26.3.1 | 8180 | 8180 |
| Eureka, Gateway, user, pharmacy, notification | voir « Modules » | identique |
| Frontend (nginx) | 4200 | 80 |
| `donnees-test` | – | – |

`donnees-test` charge les données de test, puis s'arrête : son état `Exited (0)` est normal.

### Étapes

1. Copier `application.properties.example` en `application.properties` dans `pharmacy-service` et `notification-service` (`src/main/resources/`). Ces fichiers ne sont pas versionnés.
2. Générer les jars, car les Dockerfile copient `target/*.jar`. Depuis `Backend/`, en PowerShell :

   ```powershell
   foreach ($service in 'eureka-server', 'Gateway', 'user-service', 'pharmacy-service', 'notification-service') {
     .\pharmacy-service\mvnw.cmd -f "$service/pom.xml" clean package -DskipTests
   }
   ```

3. Démarrer :

   ```powershell
   docker compose up -d --build
   ```

4. Vérifier sur http://localhost:8761 que les services sont enregistrés, puis ouvrir http://localhost:4200.

### Ordre de démarrage

| Ordre | Composant | Conteneurs |
|---|---|---|
| 1 | Eureka | `eureka-server` |
| 2 | Bases de données | `postgres`, `mongo` (avec `rabbitmq` et `keycloak`) |
| 3 | Microservices | `user-service`, `pharmacy-service`, `notification-service`, puis `donnees-test` |
| 4 | Gateway (port 5000) | `gateway` |
| 5 | Angular (port 4200) | `frontend` |

Docker lance les étapes 1 et 2 ensemble, et n'attend pas qu'un service soit prêt avant de lancer le suivant. Un service qui démarre trop tôt s'arrête et redémarre seul. Sans Docker, il faut suivre cet ordre à la main.

### Données de test

| Fichier de `docker/donnees/` | Base | Chargé par |
|---|---|---|
| `01-user.sql` | PostgreSQL `utilisateur_db` | `donnees-test` |
| `02-pharmacy.sql` | PostgreSQL `pharmacie_db` | `donnees-test` |
| `07-notification.js` | MongoDB `notification_db` | `mongo`, à la création de sa base |

`donnees-test` attend que `user-service` et `pharmacy-service` aient créé leurs tables. Il ne charge une base que si elle est vide, sinon il affiche « Données déjà présentes, rien à faire ». Pour voir le résultat :

```powershell
docker compose logs donnees-test
```

**Les données sont gardées** dans les volumes `postgres-data` et `mongo-data`, même après `docker compose down`. Pour **tout remettre à zéro** :

```powershell
docker compose down -v   # supprime les volumes, donc toutes les données
docker compose up -d
```

Ne pas exécuter les fichiers SQL à la main sur une base utilisée : ils commencent par un `TRUNCATE` qui la vide.

Après une modification du code Java, il faut régénérer le jar du service avant `docker compose up -d --build`.

## Lancer les autres services

`catalog-service`, `inventory-service`, `reservation-service` et `donation-service` se lancent sur le PC, avec Eureka démarré.

| Service | À préparer |
|---|---|
| `catalog-service` | Base `catalogue_db`, copier `application.properties.example` et y mettre le mot de passe PostgreSQL |
| `inventory-service` | MongoDB sur 27017, copier `application.properties.example` |
| `reservation-service` | MySQL sur 3306 (la base est créée automatiquement), variables `DB_USERNAME` et `DB_PASSWORD` |
| `donation-service` | Base `don_db`, copier `application.properties.example`, variables `DB_URL` et `DB_PASSWORD` |

Pour utiliser les bases du docker-compose, remplacer le port PostgreSQL par 5433 et le port MongoDB par 27018.

Puis, depuis `Backend/` :

```powershell
.\pharmacy-service\mvnw.cmd -f catalog-service/pom.xml spring-boot:run
```

`eureka-server`, `user-service` et `reservation-service` n'ont pas leur propre `mvnw.cmd`, c'est pourquoi les commandes utilisent celui de `pharmacy-service`.

## Keycloak

- Console : http://localhost:8180 (`admin` / `admin`).
- Le realm `dwelink` est importé depuis `docker/keycloak/realm-dwelink.json` au premier démarrage du conteneur.
- **Après une modification de ce fichier**, il faut recréer le conteneur. Les changements faits à la main dans la console sont alors perdus :

  ```powershell
  docker compose up -d --force-recreate keycloak
  ```

| Client | Rôles | Usage |
|---|---|---|
| `gateway` | – | Connexion du formulaire Angular et de Postman (client public) |
| `pharmacy-service` | `ADMIN`, `PHARMACIEN` | Rôles vérifiés par `pharmacy-service` |
| `notification-service` | `ADMIN` | Rôle vérifié par `notification-service` |

Le token contient aussi `utilisateurId`, le numéro de l'utilisateur dans `user-service`. Le frontend l'envoie dans l'en-tête `X-Utilisateur-Id` (`X-User-Id` pour `reservation-service`).

### Obtenir un token

Le formulaire de connexion du frontend et Postman utilisent la même requête.

`POST http://localhost:8180/realms/dwelink/protocol/openid-connect/token`, en `x-www-form-urlencoded` :

| Clé | Valeur |
|---|---|
| `grant_type` | `password` |
| `client_id` | `gateway` |
| `username` | `sami.pharmacien` |
| `password` | `Test1234!` |

### Utilisateurs de test

Mot de passe `Test1234!`. L'attribut `utilisateurId` de Keycloak correspond aux ids de `01-user.sql`.

| Identifiant Keycloak | `utilisateurId` | Email | Rôle |
|---|---|---|---|
| `admin.dwelink` | 1 | admin@dwelink.tn | ADMIN |
| `sami.pharmacien` | 2 | sami.trabelsi@dwelink.tn | PHARMACIEN, titulaire des pharmacies 1 et 5 |
| `amira.patient` | 6 | amira.haddad@gmail.com | aucun (patient ou donateur) |

Les autres utilisateurs de `01-user.sql` n'ont pas de compte Keycloak : ils ne peuvent pas se connecter au site.

## Sécurité : état actuel

- La **Gateway** exige un token Keycloak, sauf pour `/api/auth/**` et Swagger. Elle n'accepte les appels d'un navigateur que depuis http://localhost:4200 (CORS).
- `pharmacy-service` et `notification-service` vérifient aussi le token et les rôles.
- `user-service` utilise son **propre JWT**, que la Gateway refuse. `/api/utilisateurs/moi`, `/api/utilisateurs/{id}/statut` et `/api/demandes-pharmacien/**` ne sont donc utilisables qu'en direct, sur le port 8081.
- `catalog-service`, `inventory-service`, `reservation-service` et `donation-service` ne vérifient pas les rôles.

Exemples de requêtes pour `user-service` : [API_ENDPOINTS_GUIDE.md](API_ENDPOINTS_GUIDE.md).
