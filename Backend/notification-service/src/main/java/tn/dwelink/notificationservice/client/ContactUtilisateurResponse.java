package tn.dwelink.notificationservice.client;

/** Réponse de user-service : GET /api/utilisateurs/{id}/contact (mêmes champs que UserContactResponse). */
public record ContactUtilisateurResponse(Long id, String email, String prenom, String nom, String telephone) {
}
