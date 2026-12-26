package com.dwelink.reservation.producteur;

import com.dwelink.reservation.config.RabbitMQConfig;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionalEventListener;

@Slf4j
@Service
@RequiredArgsConstructor
public class ReservationProducteur {

    private final RabbitTemplate rabbitTemplate;

    /**
     * Publie l'événement sur l'exchange dwelink.events une fois la transaction validée :
     * aucun message ne part pour une opération annulée.
     * Si RabbitMQ est arrêté, la réservation reste enregistrée et l'erreur est journalisée.
     */
    @TransactionalEventListener
    public void publier(EvenementReservation evenement) {
        envoyer(evenement);
    }

    /** Envoi direct (hors commit), utilisé notamment en compensation d'une erreur après mise de côté du stock. */
    public void envoyer(EvenementReservation evenement) {
        try {
            rabbitTemplate.convertAndSend(RabbitMQConfig.EXCHANGE, cleDeRoutage(evenement.type()), evenement);
            log.info("Événement envoyé à RabbitMQ : {}", evenement);
        } catch (AmqpException e) {
            log.error("Événement non envoyé à RabbitMQ : {}", evenement, e);
        }
    }

    private static String cleDeRoutage(TypeEvenementReservation type) {
        return switch (type) {
            case RESERVATION_CREEE -> RabbitMQConfig.CLE_CREEE;
            case RESERVATION_CONFIRMEE -> RabbitMQConfig.CLE_CONFIRMEE;
            case RESERVATION_REFUSEE -> RabbitMQConfig.CLE_REFUSEE;
            case RESERVATION_ANNULEE -> RabbitMQConfig.CLE_ANNULEE;
            case RESERVATION_EXPIREE -> RabbitMQConfig.CLE_EXPIREE;
            case RESERVATION_TERMINEE -> RabbitMQConfig.CLE_TERMINEE;
        };
    }
}
