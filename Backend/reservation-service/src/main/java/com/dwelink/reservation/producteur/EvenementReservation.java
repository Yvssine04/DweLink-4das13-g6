package com.dwelink.reservation.producteur;

import com.dwelink.reservation.entity.Reservation;

import java.time.LocalDateTime;

/** Message JSON publié sur l'exchange dwelink.events (clé reservation.*). */
public record EvenementReservation(
        TypeEvenementReservation type,
        Long reservationId,
        String reference,
        Long patientId,
        Long pharmacieId,
        String codeRetrait,
        String motif,
        LocalDateTime date,
        Long pharmacienId
) {


    public static EvenementReservation de(TypeEvenementReservation type, Reservation reservation, String motif) {
        return de(type, reservation, motif, null);
    }

    public static EvenementReservation de(TypeEvenementReservation type, Reservation reservation,
                                          String motif, Long pharmacienId) {
        String code = type == TypeEvenementReservation.RESERVATION_CONFIRMEE ? reservation.getCodeRetrait() : null;
        return new EvenementReservation(type, reservation.getId(), reservation.getReference(),
                reservation.getPatientId(), reservation.getPharmacieId(), code, motif,
                LocalDateTime.now(), pharmacienId);
    }
}
