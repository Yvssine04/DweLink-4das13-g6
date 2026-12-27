# Backend DweLink

Sept microservices Spring Boot, une Gateway et un serveur Eureka. Présentation générale, équipe et architecture : [README principal](../README.md).

## Modules

| Module | Port | Nom Eureka | Base de données | Spring Boot | Dans docker-compose |
|---|---|---|---|---|---|
| `eureka-server` | 8761 | – | – | 3.2.5 | oui |
| `Gateway` | 5000 | `Gateway` | – | 4.2.0 | oui |
| `user-service` | 8081 | `USER-SERVICE` | PostgreSQL `utilisateur_db` | 3.2.5 | oui |
| `pharmacy-service` | 8082 | `pharmacy-service` | PostgreSQL `pharmacie_db` | 4.1.2 | oui |
| `catalog-service` | 8083 | `catalog-service` | PostgreSQL `catalogue_db` | 4.1.2 | oui |
| `inventory-service` | 8084 | `inventory-service` | MongoDB `stock_db` | 4.1.3 | oui |
| `reservation-service` | 8085 | `reservation-service` | MySQL `reservation_db` | 3.2.5 | oui |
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

La liste des endpoints, avec la page qui les utilise, est dans le [README du frontend](../Frontend/dwelink-frontend/README.md#endpoints-et-pages). Swagger regroupe leur documentation : http://localhost:5000/swagger-ui.html. Pour essayer les endpoints de `pharmacy-service` et `notification-service`, coller un token dans « Authorize » ([obtenir un token](#obtenir-un-token)).

## Lancer avec Docker

### Nom du projet Docker

`docker-compose.yml` fixe le nom du projet avec `name: dwelink` : les images s'appellent `dwelink-*`, les volumes `dwelink_postgres-data` et `dwelink_mongo-data`.

Avant, le projet s'appelait `backend`, comme le dossier. Si ses conteneurs tournent encore, ils bloquent le démarrage, car ils utilisent les mêmes noms et les mêmes ports. Il faut les supprimer une seule fois, depuis `Backend/` :

```powershell
docker compose -p backend down
```

Les anciens volumes `backend_postgres-data` et `backend_mongo-data` ne sont plus utilisés, mais ils restent sur le disque.

### Heure

Chaque conteneur reçoit `TZ: Africa/Tunis`. Java, PostgreSQL et MongoDB lisent cette variable : les dates renvoyées par l'API sont à l'heure de Tunisie, sans option `-Duser.timezone`. MongoDB enregistre les dates en UTC, c'est le service Java qui les convertit.

### Conteneurs

| Conteneur | Port sur le PC | Port dans Docker |
|---|---|---|
| PostgreSQL 16 | 5433 | 5432 |
| MySQL 8 | 3307 | 3306 |
| MongoDB 8 | 27018 | 27017 |
| RabbitMQ 4 | 5673, console 15673 | 5672, 15672 |
| Keycloak 26.3.1 | 8180 | 8180 |
| Eureka, Gateway, user, pharmacy, catalog, inventory, reservation, notification | voir « Modules » | identique |
| Frontend (nginx) | 4200 | 80 |
| `donnees-test` | – | – |

`donnees-test` charge les données de test, puis s'arrête : son état `Exited (0)` est normal.

### Étapes

1. Copier `application.properties.example` en `application.properties` dans `pharmacy-service`, `notification-service` et `inventory-service` (`src/main/resources/`). Ces fichiers ne sont pas versionnés.
2. Générer les jars, car les Dockerfile copient `target/*.jar`. Depuis `Backend/`, en PowerShell :

   ```powershell
   foreach ($service in 'eureka-server', 'Gateway', 'user-service', 'pharmacy-service', 'catalog-service', 'inventory-service', 'reservation-service', 'notification-service') {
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
| 2 | Bases de données | `postgres`, `mysql`, `mongo` (avec `rabbitmq` et `keycloak`) |
| 3 | Microservices | `user-service`, `pharmacy-service`, `catalog-service`, `inventory-service`, `reservation-service`, `notification-service`, puis `donnees-test` |
| 4 | Gateway (port 5000) | `gateway` |
| 5 | Angular (port 4200) | `frontend` |

Docker lance les étapes 1 et 2 ensemble, et n'attend pas qu'un service soit prêt avant de lancer le suivant. Un service qui démarre trop tôt s'arrête et redémarre seul. Sans Docker, il faut suivre cet ordre à la main.

### Données de test

| Fichier de `docker/donnees/` | Base | Chargé par |
|---|---|---|
| `01-user.sql` | PostgreSQL `utilisateur_db` | `donnees-test` |
| `02-pharmacy.sql` | PostgreSQL `pharmacie_db` | `donnees-test` |
| `03-catalog.sql` | PostgreSQL `catalogue_db` | `donnees-test` |
| `07-notification.js` | MongoDB `notification_db` | `mongo`, à la création de sa base |

`donnees-test` attend que `user-service`, `pharmacy-service` et `catalog-service` aient créé leurs tables. Il ne charge une base que si elle est vide, sinon il affiche « Données déjà présentes, rien à faire ». Pour voir le résultat :

```powershell
docker compose logs donnees-test
```

**Les données sont gardées** dans les volumes `dwelink_postgres-data` et `dwelink_mongo-data`, même après `docker compose down`. Pour **tout remettre à zéro** :

```powershell
docker compose down -v   # supprime les volumes, donc toutes les données
docker compose up -d
```

Ne pas exécuter les fichiers SQL à la main sur une base utilisée : ils commencent par un `TRUNCATE` qui la vide.

Après une modification du code Java, il faut régénérer le jar du service avant `docker compose up -d --build`.

## Lancer les autres services

`donation-service` se lance sur le PC, avec Eureka démarré. `inventory-service` peut aussi être lancé hors de Docker (pour le déboguer dans IntelliJ) : arrêter d'abord son conteneur (`docker compose stop inventory-service`).

| Service | À préparer |
|---|---|
| `inventory-service` | MongoDB du docker-compose (port 27018), RabbitMQ (port 5673) et Keycloak démarrés, copier `application.properties.example` |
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
| `catalog-service` | `ADMIN` | Rôle vérifié par `catalog-service` (écriture : créer, modifier, retirer) |
| `reservation-service` | `PATIENT`, `PHARMACIEN` | Rôles vérifiés par `reservation-service` |
| `notification-service` | `ADMIN` | Rôle vérifié par `notification-service` |
| `inventory-service` | `PHARMACIEN`, `ADMIN` | Audience du token pour `inventory-service`. Les rôles lus par `inventory-service` sont ceux du client `user-service` (donnés à l'inscription et à l'approbation d'un pharmacien) |

Le token contient aussi `utilisateurId`, le numéro de l'utilisateur dans `user-service`.

- `pharmacy-service`, `inventory-service` et `notification-service` lisent ce claim pour savoir qui fait la requête. Un token sans ce claim reçoit une erreur 403.
- Les autres services attendent ce numéro dans un en-tête, que le frontend leur envoie : `X-Utilisateur-Id`, ou `X-User-Id` pour `reservation-service`.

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

## RabbitMQ : communication asynchrone

Tous les services publient sur le même exchange topic `dwelink.events`.

**pharmacy-service** publie sur la clé `pharmacie.creee` ou `pharmacie.statut-modifie`. `notification-service` lie sa file `pharmacieQueue` à la clé `pharmacie.*` :

```json
{
  "type": "STATUT_PHARMACIE_MODIFIE",
  "pharmacieId": 4,
  "nomPharmacie": "Pharmacie Boujaafar",
  "titulaireId": 3,
  "nouveauStatut": "VALIDEE",
  "date": "2026-12-15T10:30:00"
}
```

`notification-service` enregistre alors une notification de type `PHARMACIE`, déjà `ENVOYEE` :

| Type d'événement (clé) | Publié quand | Destinataire | Notification |
|---|---|---|---|
| `PHARMACIE_CREEE` (`pharmacie.creee`) | une pharmacie est créée | chaque administrateur | « Nouvelle pharmacie à valider » |
| `STATUT_PHARMACIE_MODIFIE` (`pharmacie.statut-modifie`) | son statut change | son titulaire | « Votre pharmacie X est maintenant VALIDEE » (ou SUSPENDUE) |

- Les administrateurs prévenus sont dans la propriété `notification.admins.ids` (ids séparés par des virgules, `1` par défaut). Dans Docker, elle se change avec la variable `NOTIFICATION_ADMINS_IDS` du docker-compose.
- Si RabbitMQ est arrêté, la pharmacie est quand même enregistrée, mais la notification est perdue (erreur dans les logs de `pharmacy-service`).
- Console : http://localhost:15673 (`guest` / `guest`).

### Événements de inventory-service

| Sens | Clé (exchange `dwelink.events`) | File | Effet |
|---|---|---|---|
| reçu | `medicament.retire` (de `catalog-service`) | `stock.medicament.retire` | les lots ACTIF du médicament passent à BLOQUE |
| reçu | `reservation.refusee`, `reservation.annulee`, `reservation.expiree` (de `reservation-service`) | `stock.reservation` | libération : les boîtes mises de côté reviennent dans le stock (mouvement LIBERATION) |
| reçu | `reservation.terminee` (de `reservation-service`) | `stock.reservation` | retrait : les boîtes sortent du stock (mouvement SORTIE) |
| publié | `stock.faible` | `stockQueue` de `notification-service` (liée à `stock.*`) | notification « Stock faible » au pharmacien, ou aux administrateurs si l'opération vient d'une réservation |

- L'alerte `stock.faible` n'est envoyée que quand le stock **passe** sous le seuil, pas à chaque vente suivante.
- Un événement de réservation reçu deux fois (réservation déjà libérée ou retirée) est ignoré et noté dans les logs, sans être relu en boucle.
- Ces opérations passent par RabbitMQ et non par un appel REST, car une réservation peut expirer toute seule (tâche planifiée) : il n'y a alors aucun token à transmettre. Les routes `POST /api/stock/reservations/{id}/liberation` et `/retrait` restent disponibles pour les tests, réservées aux rôles PHARMACIEN et ADMIN.

## Postman

Deux collections passent par la Gateway avec un token Keycloak :

- `pharmacy-service/postman/DweLink_pharmacy-service.postman_collection.json`
- `notification-service/postman/DweLink_notification-service.postman_collection.json`

Le dossier « 0. Obtenir un token » connecte les trois utilisateurs de test et enregistre leurs tokens dans les variables de la collection. Il faut le lancer en premier, puis le relancer quand un token a expiré (401). Avec le Runner, lancer les dossiers dans l'ordre. La collection de `pharmacy-service` crée une pharmacie de test à chaque exécution, puis la suspend.

## Sécurité : état actuel

- La **Gateway** exige un token Keycloak, sauf pour `/api/auth/**` et Swagger. Elle n'accepte les appels d'un navigateur que depuis http://localhost:4200 (CORS).
- `pharmacy-service`, `catalog-service`, `inventory-service`, `reservation-service` et `notification-service` vérifient aussi le token et les rôles.
    - `inventory-service` vérifie en plus, par OpenFeign auprès de `pharmacy-service`, que le pharmacien est membre de la pharmacie qu'il modifie (sinon 403). La recherche `/api/disponibilite` et la lecture du stock d'une pharmacie (`GET /api/articles-stock?pharmacieId=`) sont ouvertes à tout utilisateur connecté, pour qu'un patient puisse réserver.
    - `notification-service` et `reservation-service` ignorent les en-têtes d'identité (`X-Utilisateur-Id` / `X-User-Id`). Chacun ne lit et ne modifie que ses propres ressources (ou celles de sa pharmacie pour le pharmacien).
    - `pharmacy-service` accepte `X-Utilisateur-Id` seulement s'il est égal au claim, sinon il répond 403.
- `user-service` utilise son **propre JWT**, que la Gateway refuse. `/api/utilisateurs/moi`, `/api/utilisateurs/{id}/statut` et `/api/demandes-pharmacien/**` ne sont donc utilisables qu'en direct, sur le port 8081.
- `donation-service` ne vérifie pas les rôles.

Exemples de requêtes pour `user-service` : [API_ENDPOINTS_GUIDE.md](API_ENDPOINTS_GUIDE.md).
