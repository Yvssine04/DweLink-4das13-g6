package tn.dwelink.donationservice.producteur;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionalEventListener;
import tn.dwelink.donationservice.config.RabbitMQConfig;

@Service
public class DonProducteur {

    private static final Logger log = LoggerFactory.getLogger(DonProducteur.class);

    private final RabbitTemplate rabbitTemplate;

    public DonProducteur(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    /**
     * Publie l'événement une fois la transaction validée : aucun message ne part pour une opération annulée.
     * Si RabbitMQ est arrêté, le don reste enregistré et seule la notification est perdue.
     */
    @TransactionalEventListener
    public void publier(EvenementDon evenement) {
        try {
            rabbitTemplate.convertAndSend(RabbitMQConfig.EXCHANGE, cleDeRoutage(evenement.type()), evenement);
            log.info("Evenement don envoye a RabbitMQ : {}", evenement);
        } catch (AmqpException e) {
            log.error("Evenement don non envoye a RabbitMQ : {}", evenement, e);
        }
    }

    private static String cleDeRoutage(TypeEvenementDon type) {
        return switch (type) {
            case DON_PROPOSE -> RabbitMQConfig.CLE_DON_PROPOSE;
            case DON_ACCEPTE -> RabbitMQConfig.CLE_DON_ACCEPTE;
            case DON_REFUSE -> RabbitMQConfig.CLE_DON_REFUSE;
        };
    }
}
