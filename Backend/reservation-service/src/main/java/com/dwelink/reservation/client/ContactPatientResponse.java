package com.dwelink.reservation.client;

/** Coordonnées d'un patient, lues dans user-service (GET /api/utilisateurs/{id}/contact). */
public record ContactPatientResponse(
        Long id,
        String email,
        String prenom,
        String nom,
        String telephone,
        String adresse
) {
}
