package tn.dwelink.inventoryservice.consumer;

import java.nio.charset.StandardCharsets;
import lombok.RequiredArgsConstructor;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import tn.dwelink.inventoryservice.config.RabbitMQConfig;
import tn.dwelink.inventoryservice.service.ReservationStockService;
import tools.jackson.databind.ObjectMapper;

// Écoute les événements de reservation-service : rendre (libération) ou sortir (retrait) les boîtes réservées
@Service
@RequiredArgsConstructor
public class ReservationConsumer {

    private final ReservationStockService reservationStockService;
    private final ObjectMapper objectMapper = new ObjectMapper();   // Jackson 3 (Spring Boot 4)

    // On lit le message brut : il vient d'un autre service (Spring Boot 3), on ne prend que reservationId
    @RabbitListener(queues = RabbitMQConfig.FILE_RESERVATION)
    public void recevoir(Message message) {
        String cle = message.getMessageProperties().getReceivedRoutingKey();   // ex. reservation.annulee
        String corps = new String(message.getBody(), StandardCharsets.UTF_8);
        System.out.println("Événement réservation reçu (" + cle + ") : " + corps);

        try {
            Long reservationId = objectMapper.readTree(corps).path("reservationId").asLong();
            switch (cle) {
                case RabbitMQConfig.CLE_TERMINEE -> reservationStockService.retirer(reservationId);
                case RabbitMQConfig.CLE_REFUSEE, RabbitMQConfig.CLE_ANNULEE, RabbitMQConfig.CLE_EXPIREE ->
                        reservationStockService.liberer(reservationId);
                default -> {
                    System.out.println("Clé inconnue, message ignoré");
                    return;
                }
            }
            System.out.println("Réservation " + reservationId + " traitée dans le stock (" + cle + ")");
        } catch (RuntimeException e) {
            // Déjà libérée (message reçu 2 fois), réservation inconnue ou JSON illisible :
            // on note et on continue, sinon RabbitMQ renverrait le message en boucle
            System.out.println("Événement réservation ignoré : " + e.getMessage());
        }
    }
}
