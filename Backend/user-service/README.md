# user-service

Microservice de gestion des utilisateurs, profils et demandes pharmaciens pour DweLink (port `8081`), sécurisé par Keycloak (realm `dwelink`).

## Obtenir un token

Exemple PowerShell pour récupérer un `access_token` via Keycloak (`client_id=gateway`, mot de passe `Test1234!`) :

```powershell
# Compte pharmacien (sami.pharmacien) ou administrateur (admin.dwelink)
curl.exe -s -X POST http://localhost:8180/realms/dwelink/protocol/openid-connect/token `
  -d "grant_type=password" `
  -d "client_id=gateway" `
  -d "username=sami.pharmacien" `
  -d "password=Test1234!"
```

Utilisez ensuite le `access_token` dans Postman (`Authorization -> Bearer Token`) ou via `curl.exe -H "Authorization: Bearer <token>"`.

## Captures de rendu

### Eureka : USER-SERVICE UP (localhost:8761)
![Eureka USER-SERVICE UP](docs/screenshots/eureka-user-service.png)
La capture doit montrer `USER-SERVICE` enregistré avec le statut `UP` dans le tableau de bord Eureka (`http://localhost:8761`).

### Swagger via la Gateway (localhost:5000)
![Swagger via Gateway](docs/screenshots/swagger-gateway.png)
La capture doit montrer l'interface Swagger UI accessible via `http://localhost:5000/swagger-ui/index.html` avec les endpoints de `user-service`.

### Postman : appel sans token -> 401
![Postman 401 sans token](docs/screenshots/postman-401.png)
La capture doit montrer un appel vers `http://localhost:5000/api/utilisateurs/moi` sans header `Authorization` retournant `401 Unauthorized`.

### Postman : appel avec token ADMIN -> 200
![Postman 200 avec token ADMIN](docs/screenshots/postman-200-admin.png)
La capture doit montrer un appel vers `http://localhost:5000/api/demandes-pharmacien` avec le token de `admin.dwelink` retournant `200 OK`.

### Postman : appel avec mauvais rôle -> 403
![Postman 403 mauvais rôle](docs/screenshots/postman-403.png)
La capture doit montrer un appel vers `http://localhost:5000/api/demandes-pharmacien` avec le token d'un non-administrateur (ex. `amira.patient`) retournant `403 Forbidden`.
