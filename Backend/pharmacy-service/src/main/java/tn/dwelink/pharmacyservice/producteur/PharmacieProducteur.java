package tn.dwelink.pharmacyservice.producteur;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionalEventListener;
import tn.dwelink.pharmacyservice.config.RabbitMQConfig;

@Slf4j
@Service
@RequiredArgsConstructor
public class PharmacieProducteur {

    private final RabbitTemplate rabbitTemplate;

    /**
     * Publie l'événement sur l'exchange dwelink.events une fois la transaction validée :
     * aucun message ne part pour une opération annulée.
     * Si RabbitMQ est arrêté, la pharmacie reste enregistrée et seule la notification est perdue.
     */
    @TransactionalEventListener
    public void publier(EvenementPharmacie evenement) {
        try {
            rabbitTemplate.convertAndSend(RabbitMQConfig.EXCHANGE, cleDeRoutage(evenement.type()), evenement);
            log.info("Événement envoyé à RabbitMQ : {}", evenement);
        } catch (AmqpException e) {
            log.error("Événement non envoyé à RabbitMQ : {}", evenement, e);
        }
    }

    private static String cleDeRoutage(TypeEvenement type) {
        return switch (type) {
            case PHARMACIE_CREEE -> RabbitMQConfig.CLE_PHARMACIE_CREEE;
            case STATUT_PHARMACIE_MODIFIE -> RabbitMQConfig.CLE_STATUT_MODIFIE;
        };
    }
}
