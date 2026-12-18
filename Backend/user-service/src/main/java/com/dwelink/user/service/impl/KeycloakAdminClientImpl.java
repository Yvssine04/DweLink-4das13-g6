package com.dwelink.user.service.impl;

import com.dwelink.user.service.KeycloakAdminClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.util.*;

@Service
public class KeycloakAdminClientImpl implements KeycloakAdminClient {

    private static final Logger log = LoggerFactory.getLogger(KeycloakAdminClientImpl.class);

    private final RestTemplate restTemplate;
    private final String serverUrl;
    private final String realm;
    private final String clientId;
    private final String clientSecret;

    public KeycloakAdminClientImpl(
            @Value("${keycloak.admin.server-url}") String serverUrl,
            @Value("${keycloak.admin.realm}") String realm,
            @Value("${keycloak.admin.client-id}") String clientId,
            @Value("${keycloak.admin.client-secret}") String clientSecret) {
        this.restTemplate = new RestTemplate();
        this.serverUrl = serverUrl;
        this.realm = realm;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
    }

    private String getAdminAccessToken() {
        String tokenUrl = serverUrl + "/realms/" + realm + "/protocol/openid-connect/token";
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
        body.add("grant_type", "client_credentials");
        body.add("client_id", clientId);
        body.add("client_secret", clientSecret);

        try {
            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    tokenUrl, HttpMethod.POST, new HttpEntity<>(body, headers),
                    new ParameterizedTypeReference<>() {});
            if (response.getBody() == null || !response.getBody().containsKey("access_token")) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Impossible d'obtenir un token admin Keycloak");
            }
            return (String) response.getBody().get("access_token");
        } catch (RestClientException e) {
            log.error("Keycloak injoignable lors de l'obtention du token admin", e);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Keycloak est indisponible");
        }
    }

    private HttpHeaders authHeaders(String token) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        headers.setContentType(MediaType.APPLICATION_JSON);
        return headers;
    }

    @Override
    public String createUser(String email, String password, String firstName, String lastName, Long utilisateurId, String clientRole) {
        String token = getAdminAccessToken();
        String usersUrl = serverUrl + "/admin/realms/" + realm + "/users";

        Map<String, Object> credential = Map.of(
                "type", "password",
                "value", password,
                "temporary", false
        );

        Map<String, Object> userPayload = new HashMap<>();
        userPayload.put("username", email);
        userPayload.put("email", email);
        userPayload.put("firstName", firstName);
        userPayload.put("lastName", lastName);
        userPayload.put("enabled", true);
        userPayload.put("emailVerified", true);
        userPayload.put("credentials", List.of(credential));
        userPayload.put("attributes", Map.of("utilisateurId", List.of(String.valueOf(utilisateurId))));

        try {
            ResponseEntity<Void> response = restTemplate.exchange(
                    usersUrl, HttpMethod.POST, new HttpEntity<>(userPayload, authHeaders(token)), Void.class);
            URI location = response.getHeaders().getLocation();
            if (location == null) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Keycloak n'a pas retourné l'ID utilisateur");
            }
            String path = location.getPath();
            String keycloakId = path.substring(path.lastIndexOf('/') + 1);

            if (clientRole != null && !clientRole.isBlank()) {
                assignClientRole(token, keycloakId, "user-service", clientRole);
            }
            return keycloakId;
        } catch (HttpClientErrorException.Conflict e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Un compte existe déjà avec cet email dans Keycloak");
        } catch (RestClientException e) {
            log.error("Erreur Keycloak lors de la création de l'utilisateur {}", email, e);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Keycloak est indisponible");
        }
    }

    @Override
    public void deleteUser(String keycloakId) {
        if (keycloakId == null || keycloakId.isBlank()) {
            return;
        }
        try {
            String token = getAdminAccessToken();
            String url = serverUrl + "/admin/realms/" + realm + "/users/" + keycloakId;
            restTemplate.exchange(url, HttpMethod.DELETE, new HttpEntity<>(authHeaders(token)), Void.class);
        } catch (Exception e) {
            log.error("Échec de la suppression compensatoire de l'utilisateur Keycloak {}", keycloakId, e);
        }
    }

    @Override
    public void assignPharmacienRoles(String keycloakId, String emailFallback) {
        String token = getAdminAccessToken();
        String resolvedId = resolveKeycloakId(token, keycloakId, emailFallback);
        if (resolvedId == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Compte Keycloak introuvable pour " + emailFallback);
        }

        // Retirer les rôles existants sur user-service
        removeAllClientRoles(token, resolvedId, "user-service");
        // Assigner PHARMACIEN sur user-service et pharmacy-service
        assignClientRole(token, resolvedId, "user-service", "PHARMACIEN");
        assignClientRole(token, resolvedId, "pharmacy-service", "PHARMACIEN");
    }

    @Override
    public void setUserEnabled(String keycloakId, String emailFallback, boolean enabled) {
        String token = getAdminAccessToken();
        String resolvedId = resolveKeycloakId(token, keycloakId, emailFallback);
        if (resolvedId == null) {
            log.warn("Utilisateur {} introuvable dans Keycloak (probablement un compte seedé), statut Keycloak inchangé", emailFallback);
            return;
        }
        String url = serverUrl + "/admin/realms/" + realm + "/users/" + resolvedId;
        try {
            restTemplate.exchange(url, HttpMethod.PUT, new HttpEntity<>(Map.of("enabled", enabled), authHeaders(token)), Void.class);
        } catch (RestClientException e) {
            log.error("Erreur Keycloak lors de la mise à jour du statut de {}", emailFallback, e);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Keycloak est indisponible");
        }
    }

    private String resolveKeycloakId(String token, String keycloakId, String emailFallback) {
        if (keycloakId != null && !keycloakId.isBlank()) {
            return keycloakId;
        }
        String url = serverUrl + "/admin/realms/" + realm + "/users?email=" + emailFallback + "&exact=true";
        try {
            ResponseEntity<List<Map<String, Object>>> response = restTemplate.exchange(
                    url, HttpMethod.GET, new HttpEntity<>(authHeaders(token)),
                    new ParameterizedTypeReference<>() {});
            List<Map<String, Object>> users = response.getBody();
            if (users != null && !users.isEmpty()) {
                return (String) users.get(0).get("id");
            }
            return null;
        } catch (RestClientException e) {
            log.error("Erreur Keycloak lors de la recherche de {}", emailFallback, e);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Keycloak est indisponible");
        }
    }

    private String getClientUuid(String token, String targetClientId) {
        String url = serverUrl + "/admin/realms/" + realm + "/clients?clientId=" + targetClientId;
        try {
            ResponseEntity<List<Map<String, Object>>> response = restTemplate.exchange(
                    url, HttpMethod.GET, new HttpEntity<>(authHeaders(token)),
                    new ParameterizedTypeReference<>() {});
            List<Map<String, Object>> clients = response.getBody();
            if (clients == null || clients.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Client Keycloak introuvable: " + targetClientId);
            }
            return (String) clients.get(0).get("id");
        } catch (RestClientException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Keycloak est indisponible");
        }
    }

    private void assignClientRole(String token, String userId, String targetClientId, String roleName) {
        String clientUuid = getClientUuid(token, targetClientId);
        String roleUrl = serverUrl + "/admin/realms/" + realm + "/clients/" + clientUuid + "/roles/" + roleName;
        String mappingUrl = serverUrl + "/admin/realms/" + realm + "/users/" + userId + "/role-mappings/clients/" + clientUuid;
        try {
            ResponseEntity<Map<String, Object>> roleResp = restTemplate.exchange(
                    roleUrl, HttpMethod.GET, new HttpEntity<>(authHeaders(token)),
                    new ParameterizedTypeReference<>() {});
            Map<String, Object> roleRep = roleResp.getBody();
            if (roleRep == null) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Rôle Keycloak introuvable: " + roleName);
            }
            restTemplate.exchange(mappingUrl, HttpMethod.POST, new HttpEntity<>(List.of(roleRep), authHeaders(token)), Void.class);
        } catch (RestClientException e) {
            log.error("Erreur lors de l'assignation du rôle {} sur {}", roleName, targetClientId, e);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Keycloak est indisponible");
        }
    }

    private void removeAllClientRoles(String token, String userId, String targetClientId) {
        String clientUuid = getClientUuid(token, targetClientId);
        String mappingUrl = serverUrl + "/admin/realms/" + realm + "/users/" + userId + "/role-mappings/clients/" + clientUuid;
        try {
            ResponseEntity<List<Map<String, Object>>> currentRolesResp = restTemplate.exchange(
                    mappingUrl, HttpMethod.GET, new HttpEntity<>(authHeaders(token)),
                    new ParameterizedTypeReference<>() {});
            List<Map<String, Object>> currentRoles = currentRolesResp.getBody();
            if (currentRoles != null && !currentRoles.isEmpty()) {
                restTemplate.exchange(mappingUrl, HttpMethod.DELETE, new HttpEntity<>(currentRoles, authHeaders(token)), Void.class);
            }
        } catch (RestClientException e) {
            log.error("Erreur lors de la suppression des rôles sur {}", targetClientId, e);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Keycloak est indisponible");
        }
    }
}
