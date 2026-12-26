package com.dwelink.reservation.consumer;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.LocalDateTime;

/** Message JSON publié par pharmacy-service sur dwelink.events (clé pharmacie.statut-modifie). */
@JsonIgnoreProperties(ignoreUnknown = true)
public record EvenementPharmacie(
        String type,
        Long pharmacieId,
        String nomPharmacie,
        Long titulaireId,
        String nouveauStatut,
        LocalDateTime date
) {
}
