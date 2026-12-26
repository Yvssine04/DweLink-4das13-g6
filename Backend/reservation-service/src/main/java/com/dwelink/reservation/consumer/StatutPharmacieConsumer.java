package com.dwelink.reservation.consumer;

import com.dwelink.reservation.config.RabbitMQConfig;
import com.dwelink.reservation.service.ReservationService;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;

@Slf4j
@Service
@RequiredArgsConstructor
public class StatutPharmacieConsumer {

    private static final String STATUT_SUSPENDUE = "SUSPENDUE";

    private final ObjectMapper objectMapper;
    private final ReservationService reservationService;

    @RabbitListener(queues = RabbitMQConfig.PHARMACIE_STATUT_QUEUE)
    public void recevoir(Message message) {
        String corps = new String(message.getBody(), StandardCharsets.UTF_8);
        log.info("Événement pharmacie.statut-modifie reçu : {}", corps);
        try {
            EvenementPharmacie evenement = objectMapper.readValue(corps, EvenementPharmacie.class);
            if (evenement.pharmacieId() != null && STATUT_SUSPENDUE.equals(evenement.nouveauStatut())) {
                reservationService.annulerParPharmacieSuspendue(evenement.pharmacieId());
            }
        } catch (Exception e) {
            log.error("Impossible de parser le message pharmacie.statut-modifie : {}", corps, e);
        }
    }
}
