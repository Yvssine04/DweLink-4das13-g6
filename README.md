<p align="center">
  <img src="Documentation/logo.png" alt="Logo DweLink" width="260">
</p>

<h1 align="center">DweLink</h1>

<p align="center"><b>Le lien entre patients, donateurs et pharmacies.</b></p>

<p align="center">
Projet du module <b>Architecture Web Distribuée (AWD)</b> – classe 4DAS13, groupe 6 – 2026-2027
</p>

---

## Sujet

DweLink est une plateforme qui permet :

- aux **patients** de rechercher un médicament, de trouver une pharmacie qui l'a et de le réserver ;
- aux **pharmaciens** de gérer leur pharmacie, leur stock, leurs réservations et les dons reçus ;
- aux **donateurs** de donner leurs médicaments inutilisés à des pharmacies ;
- aux **administrateurs** de valider les pharmacies, de gérer le catalogue et d'envoyer des notifications.

## Équipe et microservices

| Microservice | Dossier | Responsable | Port | Base de données |
|---|---|---|---|---|
| Gestion des utilisateurs et des inscriptions | `user-service` | Hichem Jemaiel | 8081 | PostgreSQL `utilisateur_db` |
| Gestion des pharmacies | `pharmacy-service` | Mohamed Yassine Ben Aïssa | 8082 | PostgreSQL `pharmacie_db` |
| Catalogue des médicaments | `catalog-service` | Wejdene Bouali | 8083 | PostgreSQL `catalogue_db` |
| Gestion du stock et des alertes | `inventory-service` | Rayen Sassi | 8084 | MongoDB `stock_db` |
| Gestion des réservations | `reservation-service` | Roua Selmi | 8085 | MySQL `reservation_db` |
| Dons et solidarité | `donation-service` | Mohamed Yassine Azzouz | 8086 | PostgreSQL `don_db` |
| Gestion des notifications | `notification-service` | Toute l'équipe | 8087 | MongoDB `notification_db` |

| Composant technique | Port | Rôle |
|---|---|---|
| Gateway | 5000 | Point d'entrée unique de l'API |
| Eureka | 8761 | Annuaire des microservices |
| Keycloak | 8180 | Connexion des utilisateurs et rôles |
| RabbitMQ | 5673 (AMQP), 15673 (console) | Messages entre microservices |
| Frontend Angular | 4200 | Interface web |

Les ports de RabbitMQ sont ceux de `docker-compose.yml`. Une installation locale utilise 5672 et 15672.

## Architecture

```
 Navigateur ── Frontend Angular (4200) ── formulaire de connexion ──> Keycloak (8180)
                        │
                        │ token Keycloak
                        ▼
                 Gateway (5000) ──────── Eureka (8761)
                        │
   ┌───────┬────────┬───┴─────┬───────────┬──────────┬────────────┐
   ▼       ▼        ▼         ▼           ▼          ▼            ▼
 user   pharmacy  catalog  inventory  reservation  donation  notification
 8081     8082     8083      8084        8085        8086        8087
```

- **Gateway** (Spring Cloud Gateway) : redirige `/api/**` vers le bon microservice, trouvé dans Eureka. Elle exige un token Keycloak, sauf pour `/api/auth/**` et la documentation Swagger.
- **Eureka** : chaque microservice s'y enregistre sous son nom.
- **OpenFeign** (appels synchrones) : `pharmacy-service` et `notification-service` appellent `user-service` ; `inventory-service` appelle `pharmacy-service` (le pharmacien est-il membre de la pharmacie ? coordonnées pour la recherche de disponibilité) ; `reservation-service` appelle `catalog-service`, `pharmacy-service` et `inventory-service` (mise de côté des boîtes).
- **RabbitMQ** (messages asynchrones) : `pharmacy-service` publie un message JSON dans `pharmacieQueue` quand une pharmacie est créée ou change de statut. `notification-service` le reçoit et enregistre une notification. `catalog-service` publie sur la clé `medicament.retire` quand un médicament est retiré du marché ; les consommateurs sont `reservation-service`, `inventory-service` (il bloque les lots du médicament) et `donation-service`. `reservation-service` publie `reservation.refusee`, `reservation.annulee`, `reservation.expiree` et `reservation.terminee` : `inventory-service` les reçoit dans sa file `stock.reservation` et rend ou sort les boîtes réservées. `inventory-service` publie `stock.faible` quand un article passe sous son seuil d'alerte ; `notification-service` prévient le pharmacien.
- **Keycloak** : realm `dwelink`. L'utilisateur se connecte dans la page Angular, qui demande le token à Keycloak. Les rôles sont vérifiés par `pharmacy-service` (ADMIN, PHARMACIEN), `catalog-service` (ADMIN), `reservation-service` (PATIENT, PHARMACIEN), `inventory-service` (PHARMACIEN, ADMIN) et `notification-service` (ADMIN). `pharmacy-service`, `catalog-service`, `inventory-service` et `notification-service` lisent aussi l'utilisateur dans le token : chacun ne voit que ses données.
- **Docker** : `Backend/docker-compose.yml` lance le frontend et une partie du backend (voir ci-dessous).

## Technologies

Angular 22 · Java 17 · Spring Boot · Spring Cloud (Gateway, Eureka, OpenFeign) · Keycloak 26 · RabbitMQ · PostgreSQL · MongoDB · MySQL · Docker

## Lancement

### 1. Avec Docker

Prérequis : Docker Desktop et un JDK 17 ou plus récent.

Le docker-compose contient Eureka, la Gateway, Keycloak, RabbitMQ, PostgreSQL, MySQL, MongoDB, `user-service`, `pharmacy-service`, `catalog-service`, `inventory-service`, `reservation-service`, `notification-service` et le frontend. Il faut d'abord générer les jars des services Java (PowerShell, depuis la racine du dépôt) :

```powershell
# Une seule fois : fichiers de configuration locaux, non versionnés
Copy-Item Backend/pharmacy-service/src/main/resources/application.properties.example Backend/pharmacy-service/src/main/resources/application.properties
Copy-Item Backend/notification-service/src/main/resources/application.properties.example Backend/notification-service/src/main/resources/application.properties
Copy-Item Backend/inventory-service/src/main/resources/application.properties.example Backend/inventory-service/src/main/resources/application.properties

# Génération des jars
foreach ($service in 'eureka-server', 'Gateway', 'user-service', 'pharmacy-service', 'catalog-service', 'inventory-service', 'reservation-service', 'notification-service') {
  .\Backend\pharmacy-service\mvnw.cmd -f "Backend/$service/pom.xml" clean package -DskipTests
}

docker compose -f Backend/docker-compose.yml up -d --build
```

L'application s'ouvre sur http://localhost:4200. Les composants démarrent dans cet ordre :

| Ordre | Composant | Conteneurs |
|---|---|---|
| 1 | Eureka | `eureka-server` |
| 2 | Bases de données | `postgres`, `mysql`, `mongo` (avec `rabbitmq` et `keycloak`) |
| 3 | Microservices | `user-service`, `pharmacy-service`, `catalog-service`, `inventory-service`, `reservation-service`, `notification-service`, puis `donnees-test` |
| 4 | Gateway (port 5000) | `gateway` |
| 5 | Angular (port 4200) | `frontend` |

Docker lance les étapes 1 et 2 ensemble. Au premier démarrage, il faut attendre une à deux minutes que les services soient enregistrés dans Eureka.

Le projet Docker s'appelle `dwelink` (images `dwelink-*`, volumes `dwelink_postgres-data` et `dwelink_mongo-data`). Tous les conteneurs sont à l'heure de Tunisie. Si l'ancienne version, nommée `backend`, tourne encore, il faut d'abord l'arrêter : voir [Backend/README.md](Backend/README.md#nom-du-projet-docker).

**Données** : au premier démarrage, les données de test sont chargées automatiquement. Elles sont ensuite **gardées** d'un démarrage à l'autre, même après `docker compose down`. Pour tout remettre à zéro :

```powershell
docker compose -f Backend/docker-compose.yml down -v   # supprime aussi les volumes, donc toutes les données
docker compose -f Backend/docker-compose.yml up -d
```

`donation-service` n'est pas dans le docker-compose. Il se lance à part : voir [Backend/README.md](Backend/README.md).

### 2. Frontend en développement

Pour modifier le frontend, le lancer hors de Docker. Le port 4200 doit être libre : on arrête d'abord le conteneur.

```powershell
docker compose -f Backend/docker-compose.yml stop frontend
cd Frontend/dwelink-frontend
npm install
npm start
```

Détails : [Frontend/dwelink-frontend/README.md](Frontend/dwelink-frontend/README.md).

### 3. Utilisateurs de test

Ils se connectent avec le formulaire de la page `/connexion`, mot de passe `Test1234!`.

| Identifiant | Rôle | Numéro d'utilisateur DweLink |
|---|---|---|
| `admin.dwelink` | ADMIN (arrive sur le tableau de bord) | 1 |
| `sami.pharmacien` | PHARMACIEN | 2 |
| `amira.patient` | aucun (patient ou donateur) | 6 |

Ces numéros correspondent aux utilisateurs chargés dans `utilisateur_db` : voir [Backend/README.md](Backend/README.md#données-de-test).

## Structure du dépôt

```
DweLink-4das13-g6/
├── Backend/
│   ├── eureka-server/            annuaire des services
│   ├── Gateway/                  point d'entrée de l'API
│   ├── user-service/
│   ├── pharmacy-service/
│   ├── catalog-service/
│   ├── inventory-service/
│   ├── reservation-service/
│   ├── donation-service/
│   ├── notification-service/
│   ├── docker/                   script PostgreSQL, realm Keycloak et données de test
│   ├── docker-compose.yml
│   └── README.md
├── Frontend/
│   └── dwelink-frontend/         application Angular
├── Documentation/
│   ├── Presentation/             rapport et présentation (PDF)
│   ├── Diagrams/                 diagrammes de classes (01 à 07)
│   └── logo.png
└── README.md
```

## Documentation

- **Rapport de conception** : [DweLink_Rapport.pdf](Documentation/Presentation/DweLink_Rapport.pdf)
- **Présentation** : [DweLink_Presentation.pdf](Documentation/Presentation/DweLink_Presentation.pdf)
- **Diagrammes de classes** : [Documentation/Diagrams](Documentation/Diagrams)

## Organisation

- Une branche par fonctionnalité : `feature/<nom>` (exemple : `feature/pharmacy-service`).
- Fusion dans `main` par pull request, après relecture.
- Messages de commit clairs, en français (exemple : `feat(pharmacy): ajout de l'entité Pharmacie`).
- Les fichiers d'IDE, les dossiers `target/`, `node_modules/` et `dist/` ne sont pas envoyés (voir `.gitignore`).
- Suivi des tâches avec GitHub Projects.
