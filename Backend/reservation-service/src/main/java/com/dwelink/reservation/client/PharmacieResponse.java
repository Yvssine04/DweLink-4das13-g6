package com.dwelink.reservation.client;

public record PharmacieResponse(
        Long id,
        String nom,
        String statut,
        Long titulaireId
) {
}
