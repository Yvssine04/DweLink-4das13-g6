package com.dwelink.reservation.client;

public record MedicamentResponse(
        Long id,
        String nomCommercial,
        Boolean ordonnanceRequise,
        String statut
) {
}
