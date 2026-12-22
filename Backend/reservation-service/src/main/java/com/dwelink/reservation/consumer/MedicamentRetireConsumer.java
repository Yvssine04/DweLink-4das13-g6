package com.dwelink.reservation.consumer;

import com.dwelink.reservation.config.RabbitMQConfig;
import com.dwelink.reservation.service.ReservationService;
import com.fasterxml.jackson.databind.JsonNode;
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
public class MedicamentRetireConsumer {

    private final ObjectMapper objectMapper;
    private final ReservationService reservationService;

    @RabbitListener(queues = RabbitMQConfig.QUEUE)
    public void recevoir(Message message) {
        String corps = new String(message.getBody(), StandardCharsets.UTF_8);
        log.info("Événement medicament.retire reçu : {}", corps);
        try {
            JsonNode json = objectMapper.readTree(corps);
            JsonNode idNode = json.get("medicamentId");
            if (idNode == null || !idNode.canConvertToLong()) {
                log.warn("Message medicament.retire sans medicamentId valide : {}", corps);
                return;
            }
            reservationService.refuserParMedicamentRetire(idNode.asLong());
        } catch (Exception e) {
            log.error("Impossible de parser le message medicament.retire : {}", corps, e);
        }
    }
}