package com.dwelink.user.service;

public interface KeycloakAdminClient {
    /**
     * Crée un utilisateur dans Keycloak avec l'attribut utilisateurId et lui assigne le rôle client (si non null).
     * @return l'identifiant UUID Keycloak de l'utilisateur créé
     */
    String createUser(String email, String password, String firstName, String lastName, Long utilisateurId, String clientRole);

    /**
     * Supprime un utilisateur Keycloak (compensation si la base échoue après création).
     */
    void deleteUser(String keycloakId);

    /**
     * Approuve un pharmacien : retire les anciens rôles sur user-service et assigne PHARMACIEN sur user-service et pharmacy-service.
     */
    void assignPharmacienRoles(String keycloakId, String emailFallback);

    /**
     * Active ou désactive un utilisateur dans Keycloak.
     * Si keycloakId est null, recherche par email ; si introuvable, ne lève pas d'erreur (compte seedé).
     */
    void setUserEnabled(String keycloakId, String emailFallback, boolean enabled);
}
