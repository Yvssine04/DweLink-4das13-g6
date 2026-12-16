package tn.dwelink.catalogservice.client;

public record UtilisateurResponse(
        Long id, String email, String prenom, String nom, String role, String statut) {}
