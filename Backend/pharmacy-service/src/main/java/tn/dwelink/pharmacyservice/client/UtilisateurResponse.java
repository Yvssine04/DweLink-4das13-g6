package tn.dwelink.pharmacyservice.client;

/** Réponse de user-service : GET /api/utilisateurs/{id} (mêmes champs que UserInternalResponse). */
public record UtilisateurResponse(Long id, String email, String prenom, String nom, String role, String statut) {
}
