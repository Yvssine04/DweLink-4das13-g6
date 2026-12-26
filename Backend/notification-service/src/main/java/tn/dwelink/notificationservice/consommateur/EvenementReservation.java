package tn.dwelink.notificationservice.consommateur;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/** Événement publié par reservation-service (seuls les champs utiles ici). */
@JsonIgnoreProperties(ignoreUnknown = true)
public record EvenementReservation(Long reservationId, String reference, Long patientId,
                                   Long pharmacieId, String codeRetrait, String motif,Long pharmacienId) {
}